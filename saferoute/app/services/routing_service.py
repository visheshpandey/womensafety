import uuid
import hashlib
import functools
import httpx
from datetime import datetime, timezone
from typing import Optional

import networkx as nx
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.route import Route
from app.schemas.route import RouteResponse, GeoJSONLineString, RiskFactors
from app.services.safety_service import compute_safety_score
from app.utils.graph import build_grid_graph, nearest_node
from app.utils.geo import haversine
from app.utils.logger import get_logger

logger = get_logger(__name__)

# LRU cache for graph objects keyed by bounding-box hash (max 50, TTL handled externally)
_graph_cache: dict = {}
_CACHE_MAX = 50


def _bbox_key(src_lat, src_lng, dst_lat, dst_lng) -> str:
    raw = f"{src_lat:.4f},{src_lng:.4f},{dst_lat:.4f},{dst_lng:.4f}"
    return hashlib.md5(raw.encode()).hexdigest()


async def _fetch_osrm_route(src_lat, src_lng, dst_lat, dst_lng) -> list[list[float]]:
    url = f"http://router.project-osrm.org/route/v1/walking/{src_lng},{src_lat};{dst_lng},{dst_lat}?overview=full&geometries=geojson"
    async with httpx.AsyncClient() as client:
        response = await client.get(url, timeout=10.0)
        if response.status_code != 200:
            raise Exception(f"OSRM API failed with status {response.status_code}")
        data = response.json()
        if not data.get("routes"):
            raise Exception("No route found by OSRM")
        return data["routes"][0]["geometry"]["coordinates"]


async def _fetch_osrm_alternatives(src_lat, src_lng, dst_lat, dst_lng) -> list[list[list[float]]]:
    url = f"http://router.project-osrm.org/route/v1/walking/{src_lng},{src_lat};{dst_lng},{dst_lat}?overview=full&geometries=geojson&alternatives=true"
    async with httpx.AsyncClient() as client:
        response = await client.get(url, timeout=10.0)
        if response.status_code != 200:
            raise Exception(f"OSRM API failed with status {response.status_code}")
        data = response.json()
        if not data.get("routes"):
            raise Exception("No route found by OSRM")
        return [r["geometry"]["coordinates"] for r in data["routes"]]


async def compute_safest_route(

    src_lat: float,
    src_lng: float,
    dst_lat: float,
    dst_lng: float,
    user_id: Optional[uuid.UUID],
    db: AsyncSession,
) -> RouteResponse:
    if abs(src_lat - dst_lat) < 1e-6 and abs(src_lng - dst_lng) < 1e-6:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Source and destination are the same")

    try:
        coordinates = await _fetch_osrm_route(src_lat, src_lng, dst_lat, dst_lng)
        logger.info("Successfully fetched route from OSRM")
    except Exception as e:
        logger.error(f"OSRM failed: {e}. Falling back to grid graph.")
        G = await _get_or_build_graph(src_lat, src_lng, dst_lat, dst_lng, db, mode="safe")
        src_node = nearest_node(G, src_lat, src_lng)
        dst_node = nearest_node(G, dst_lat, dst_lng)
        try:
            path_nodes = nx.dijkstra_path(G, src_node, dst_node, weight="weight")
            coordinates = [[node[1], node[0]] for node in path_nodes]
        except nx.NetworkXNoPath:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="No routable path exists between the given coordinates")

    return await _build_response(coordinates, src_lat, src_lng, dst_lat, dst_lng, user_id, db)


async def compute_alternative_routes(
    src_lat: float,
    src_lng: float,
    dst_lat: float,
    dst_lng: float,
    user_id: Optional[uuid.UUID],
    db: AsyncSession,
) -> list[RouteResponse]:
    try:
        paths_coordinates = await _fetch_osrm_alternatives(src_lat, src_lng, dst_lat, dst_lng)
        logger.info(f"Successfully fetched {len(paths_coordinates)} alternative routes from OSRM")
    except Exception as e:
        logger.error(f"OSRM alternatives failed: {e}. Falling back to single route.")
        try:
            coord = await _fetch_osrm_route(src_lat, src_lng, dst_lat, dst_lng)
            paths_coordinates = [coord]
        except Exception as e2:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail=f"No route found: {e2}")
        
    results = []
    for coord in paths_coordinates:
        res = await _build_response(coord, src_lat, src_lng, dst_lat, dst_lng, user_id, db)
        results.append(res)
        
    # Sort results by safety score descending (safest first)
    results.sort(key=lambda x: x.safety_score, reverse=True)
    return results


async def compute_shortest_route(

    src_lat: float,
    src_lng: float,
    dst_lat: float,
    dst_lng: float,
    user_id: Optional[uuid.UUID],
    db: AsyncSession,
) -> RouteResponse:
    return await compute_safest_route(src_lat, src_lng, dst_lat, dst_lng, user_id, db)


async def _get_or_build_graph(
    src_lat, src_lng, dst_lat, dst_lng, db: AsyncSession, mode: str
) -> nx.DiGraph:
    key = _bbox_key(src_lat, src_lng, dst_lat, dst_lng) + mode
    if key in _graph_cache:
        return _graph_cache[key]

    G = build_grid_graph(src_lat, src_lng, dst_lat, dst_lng)

    if mode == "safe":
        ts = datetime.now(timezone.utc)
        for u, v, data in G.edges(data=True):
            mid_lat = (u[0] + v[0]) / 2
            mid_lng = (u[1] + v[1]) / 2
            score, _ = await compute_safety_score(mid_lat, mid_lng, db, ts)
            G[u][v]["weight"] = 1.0 - score  # lower safety → higher weight

    if len(_graph_cache) >= _CACHE_MAX:
        oldest = next(iter(_graph_cache))
        del _graph_cache[oldest]
    _graph_cache[key] = G
    return G


async def _build_response(
    coordinates: list,
    src_lat, src_lng, dst_lat, dst_lng,
    user_id: Optional[uuid.UUID],
    db: AsyncSession,
) -> RouteResponse:
    ts = datetime.now(timezone.utc)

    total_dist = 0
    scores = []
    features = []
    all_risk = {
        "crime_index": 0.0,
        "lighting_score": 1.0,
        "time_modifier": 0.0,
        "crowd_density": 0.0,
        "report_density": 0.0,
    }

    for i in range(len(coordinates) - 1):
        p1 = coordinates[i]
        p2 = coordinates[i + 1]
        
        mid_lat = (p1[1] + p2[1]) / 2
        mid_lng = (p1[0] + p2[0]) / 2
        
        score, rf = await compute_safety_score(mid_lat, mid_lng, db, ts)
        scores.append(score)
        all_risk = rf  # use last segment's risk factors as representative
        
        risk = "low"
        if score < 0.4:
            risk = "high"
        elif score < 0.7:
            risk = "medium"
            
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": [p1, p2]
            },
            "properties": {
                "risk": risk,
                "safety_score": score
            }
        })
        
        total_dist += haversine(p1[1], p1[0], p2[1], p2[0])

    avg_score = round(sum(scores) / len(scores), 4) if scores else 0.5

    path_geojson = {
        "type": "FeatureCollection",
        "features": features
    }

    route = Route(
        user_id=user_id,
        source_lat=src_lat,
        source_lng=src_lng,
        dest_lat=dst_lat,
        dest_lng=dst_lng,
        safety_score=avg_score,
        path=path_geojson,
    )
    db.add(route)
    await db.commit()
    await db.refresh(route)

    estimated_minutes = round((total_dist / 1000) / 5 * 60, 1)  # 5 km/h walking

    logger.info(
        f"route_computed user={user_id} score={avg_score} dist={total_dist:.1f}m"
    )

    from app.schemas.route import GeoJSONFeatureCollection, RiskFactors
    
    return RouteResponse(
        route_id=route.id,
        safety_score=avg_score,
        distance_meters=round(total_dist, 2),
        estimated_minutes=estimated_minutes,
        path=GeoJSONFeatureCollection(**path_geojson),
        risk_factors=RiskFactors(**all_risk),
    )

