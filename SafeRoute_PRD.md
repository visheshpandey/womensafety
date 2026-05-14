# Product Requirements Document (PRD)

## Intelligent Safe Route Navigation System for Women and Vulnerable Groups

---

**Document Version:** 1.0  
**Status:** Draft — Ready for Engineering Review  
**Author:** Product & Engineering Team  
**Last Updated:** May 2026  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Goals and Success Metrics](#3-goals-and-success-metrics)
4. [User Personas](#4-user-personas)
5. [System Architecture Overview](#5-system-architecture-overview)
6. [Tech Stack Specification](#6-tech-stack-specification)
7. [Project Structure](#7-project-structure)
8. [Database Design](#8-database-design)
9. [Authentication & Security](#9-authentication--security)
10. [API Specification](#10-api-specification)
11. [Core Business Logic](#11-core-business-logic)
12. [Geospatial Support](#12-geospatial-support)
13. [Performance Requirements](#13-performance-requirements)
14. [Error Handling Strategy](#14-error-handling-strategy)
15. [Logging & Observability](#15-logging--observability)
16. [CORS & Middleware](#16-cors--middleware)
17. [Seed Data & Testing](#17-seed-data--testing)
18. [Deployment & Run Instructions](#18-deployment--run-instructions)
19. [Dependencies — requirements.txt](#19-dependencies--requirementstxt)
20. [Future Roadmap](#20-future-roadmap)
21. [Constraints & Non-Negotiables](#21-constraints--non-negotiables)

---

## 1. Executive Summary

SafeRoute is a production-grade, async-first RESTful backend system that computes navigational routes optimized for **personal safety** rather than purely for distance or travel time. The system targets women, solo travelers, elderly individuals, and other vulnerable groups who face elevated risk in certain environments, neighborhoods, or times of day.

The backend ingests geographic coordinates, evaluates a multi-factor dynamic safety score for every road segment in its graph, and returns the path that minimizes exposure to risk — not necessarily the shortest or fastest path. Community-generated safety reports, time-based risk modifiers, and simulated environmental signals collectively drive the scoring engine.

---

## 2. Problem Statement

Traditional navigation applications (Google Maps, Apple Maps, Waze) optimize exclusively for distance, speed, or traffic. They do not account for:

- **Crime likelihood** at a given location or time of day
- **Lighting conditions** along a route
- **Crowd density** and its protective or threatening nature
- **Community-reported incidents** such as harassment, assault, or unsafe infrastructure
- **Time-based risk elevations** such as late-night traversal of isolated zones

This gap leaves vulnerable populations — particularly women navigating alone — exposed to preventable risk. SafeRoute closes this gap with a dedicated safety-first routing engine backed by a real-time data model.

---

## 3. Goals and Success Metrics

### Primary Goals

| Goal | Description |
|------|-------------|
| Safety-first routing | Compute routes that minimize risk exposure, even if longer |
| Community empowerment | Allow users to submit and benefit from crowd-sourced safety signals |
| Emergency response | Enable one-tap SOS alerts with live location data |
| Extensibility | Support plug-in of real-time crime APIs, IoT sensors, and ML models |

### Key Success Metrics (KPIs)

| Metric | Target |
|--------|--------|
| Route computation latency (P95) | < 800ms for city-scale graphs |
| API uptime | 99.9% |
| Authentication response time | < 200ms |
| Safety report ingestion | < 100ms end-to-end |
| SOS trigger acknowledgement | < 300ms |
| Concurrent user capacity (initial) | 1,000 simultaneous sessions |

---

## 4. User Personas

### Persona A — Primary User: Vulnerable Individual
- **Who:** Woman, elderly person, solo traveler
- **Need:** Find the safest walking or transit route between two points
- **Behavior:** Uses the app at any time of day; more likely to use late at night
- **Key Feature:** Safest route with explained score

### Persona B — Community Reporter
- **Who:** Any registered user who has witnessed or experienced an unsafe situation
- **Need:** Flag an area as unsafe to help others avoid it
- **Behavior:** Submits reports after an incident or during travel
- **Key Feature:** POST /report endpoint

### Persona C — Emergency Responder / Guardian
- **Who:** Family member, police integration, emergency service
- **Need:** Receive location data when a user triggers an SOS
- **Behavior:** Receives push notification or alert on SOS trigger
- **Key Feature:** POST /sos/trigger endpoint

---

## 5. System Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                      CLIENT LAYER                       │
│         (Mobile App / Web App / Third-Party)            │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS / REST
┌────────────────────────▼────────────────────────────────┐
│                    FASTAPI APPLICATION                   │
│  ┌─────────┐  ┌──────────┐  ┌───────┐  ┌───────────┐  │
│  │  Auth   │  │  Routes  │  │  SOS  │  │  Reports  │  │
│  │ Router  │  │  Router  │  │Router │  │  Router   │  │
│  └────┬────┘  └────┬─────┘  └───┬───┘  └─────┬─────┘  │
│       │            │             │             │        │
│  ┌────▼────────────▼─────────────▼─────────────▼─────┐ │
│  │              SERVICE LAYER                         │ │
│  │  AuthService  RoutingService  SOSService           │ │
│  │  UserService  SafetyScorer   ReportService         │ │
│  └────────────────────┬────────────────────────────── ┘ │
│                       │                                  │
│  ┌────────────────────▼────────────────────────────── ┐ │
│  │            CORE UTILITIES                           │ │
│  │  JWTHandler  GraphBuilder  GeoUtils  RiskModifiers  │ │
│  └────────────────────┬────────────────────────────── ┘ │
└───────────────────────┼─────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────┐
│               DATABASE LAYER                            │
│         PostgreSQL 15 + PostGIS Extension               │
│    (Users, Locations, SafetyReports, Routes tables)     │
└─────────────────────────────────────────────────────────┘
```

---

## 6. Tech Stack Specification

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| Language | Python | 3.11 | Native async, performance improvements |
| Web Framework | FastAPI | 0.111+ | Async-first, auto OpenAPI docs, Pydantic integration |
| ASGI Server | Uvicorn | 0.29+ | High-throughput async server |
| Database | PostgreSQL | 15+ | Mature, robust, PostGIS support |
| Spatial Extension | PostGIS | 3.4+ | Native geospatial indexing and queries |
| ORM | SQLAlchemy | 2.0+ | Async ORM, declarative models |
| Async DB Driver | asyncpg | 0.29+ | Native async PostgreSQL driver |
| Data Validation | Pydantic | 2.x | Request/response schemas, type safety |
| Graph Routing | NetworkX | 3.x | Dijkstra/A* algorithms, flexible graph API |
| Password Hashing | bcrypt (passlib) | Latest | Industry-standard hashing |
| JWT | python-jose | 3.x | Token creation and verification |
| Config Management | pydantic-settings | 2.x | Environment-based configuration |
| GeoJSON | geojson-pydantic | 1.x | Typed GeoJSON response models |

---

## 7. Project Structure

```
saferoute/
├── app/
│   ├── main.py                  # Application factory, middleware, router registration
│   ├── core/
│   │   ├── config.py            # Environment config via pydantic-settings
│   │   └── security.py          # JWT creation, verification, bcrypt hashing
│   ├── db/
│   │   ├── base.py              # DeclarativeBase, metadata
│   │   └── session.py           # Async engine, session factory, dependency
│   ├── models/
│   │   ├── user.py              # User ORM model
│   │   ├── location.py          # Location ORM model
│   │   ├── safety_report.py     # SafetyReport ORM model
│   │   └── route.py             # Route ORM model
│   ├── schemas/
│   │   ├── auth.py              # RegisterRequest, LoginRequest, TokenResponse
│   │   ├── user.py              # UserOut schema
│   │   ├── route.py             # RouteRequest, RouteResponse
│   │   ├── report.py            # ReportCreate, ReportOut, NearbyQuery
│   │   └── sos.py               # SOSRequest, SOSResponse
│   ├── routes/
│   │   ├── auth.py              # /auth/register, /auth/login
│   │   ├── user.py              # /user/me
│   │   ├── routing.py           # /route/safest, /route/shortest
│   │   ├── report.py            # /report POST + GET /report/nearby
│   │   └── sos.py               # /sos/trigger
│   ├── services/
│   │   ├── auth_service.py      # Registration, login, token issuance
│   │   ├── user_service.py      # Profile retrieval
│   │   ├── routing_service.py   # Graph construction and path computation
│   │   ├── safety_service.py    # Safety scoring engine
│   │   ├── report_service.py    # Report CRUD and proximity queries
│   │   └── sos_service.py       # SOS alert simulation
│   └── utils/
│       ├── geo.py               # Haversine distance, bounding box helpers
│       ├── graph.py             # NetworkX graph builder
│       ├── risk.py              # Time-based and density risk modifiers
│       └── logger.py            # Structured logging setup
├── scripts/
│   └── seed.py                  # Database seeding script
├── .env.example                 # Environment variable template
├── requirements.txt             # Pinned dependencies
└── README.md                    # Run instructions
```

---

## 8. Database Design

### 8.1 Overview

The database layer uses PostgreSQL 15 with the PostGIS extension enabled. All geospatial fields use the `GEOGRAPHY` type for accurate distance calculations on the Earth's surface. All primary keys are UUID v4 for distribution safety and security.

### 8.2 Table: `users`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK, default gen_random_uuid() | |
| `name` | VARCHAR(100) | NOT NULL | Full display name |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | Used as login identity |
| `hashed_password` | VARCHAR(255) | NOT NULL | bcrypt hash, never raw |
| `phone` | VARCHAR(20) | NULLABLE | For SOS contact |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | |

**Indexes:**
- `idx_users_email` — unique B-tree on `email`

### 8.3 Table: `locations`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → users.id, ON DELETE CASCADE | |
| `latitude` | DOUBLE PRECISION | NOT NULL | WGS84 decimal degrees |
| `longitude` | DOUBLE PRECISION | NOT NULL | WGS84 decimal degrees |
| `timestamp` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | |

**Indexes:**
- `idx_locations_user_id` — B-tree on `user_id`
- `idx_locations_timestamp` — B-tree on `timestamp DESC`

### 8.4 Table: `safety_reports`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → users.id, ON DELETE SET NULL | Nullable for anonymity |
| `latitude` | DOUBLE PRECISION | NOT NULL | |
| `longitude` | DOUBLE PRECISION | NOT NULL | |
| `report_type` | VARCHAR(50) | NOT NULL | Enum: HARASSMENT, ASSAULT, POOR_LIGHTING, UNSAFE_CROWD, INFRASTRUCTURE, OTHER |
| `description` | TEXT | NULLABLE | Free-text detail |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | |

**PostGIS Column (virtual):**
- `geog` — computed `GEOGRAPHY(POINT, 4326)` used for spatial proximity queries

**Indexes:**
- `idx_reports_geo` — GIST spatial index on geography point
- `idx_reports_created_at` — B-tree on `created_at DESC`

### 8.5 Table: `routes`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → users.id, NULLABLE | |
| `source_lat` | DOUBLE PRECISION | NOT NULL | |
| `source_lng` | DOUBLE PRECISION | NOT NULL | |
| `dest_lat` | DOUBLE PRECISION | NOT NULL | |
| `dest_lng` | DOUBLE PRECISION | NOT NULL | |
| `safety_score` | FLOAT | NOT NULL | 0.0 (very unsafe) to 1.0 (very safe) |
| `path` | JSONB | NOT NULL | GeoJSON LineString |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | |

**Indexes:**
- `idx_routes_user_id` — B-tree on `user_id`
- `idx_routes_safety_score` — B-tree on `safety_score DESC`

### 8.6 Entity Relationship Diagram

```
users ────────────┬── has many ──► locations
  │               │
  │               └── has many ──► safety_reports
  │
  └── has many ──────────────────► routes
```

---

## 9. Authentication & Security

### 9.1 Registration Flow

```
Client POST /auth/register
  │
  ├─ Pydantic validates: email format, password min-length 8
  ├─ Check email uniqueness in DB (raise 409 if duplicate)
  ├─ Hash password with bcrypt (12 rounds)
  ├─ Insert user row
  └─ Return 201 with UserOut schema (no password fields)
```

### 9.2 Login Flow

```
Client POST /auth/login
  │
  ├─ Look up user by email
  ├─ Verify bcrypt hash (constant-time comparison)
  ├─ Generate access_token (JWT, HS256, expires in 30 minutes)
  ├─ Generate refresh_token (JWT, HS256, expires in 7 days)
  └─ Return TokenResponse { access_token, refresh_token, token_type: "bearer" }
```

### 9.3 JWT Token Structure

**Access Token Payload:**
```json
{
  "sub": "<user_uuid>",
  "email": "user@example.com",
  "type": "access",
  "exp": 1234567890,
  "iat": 1234567890
}
```

**Refresh Token Payload:**
```json
{
  "sub": "<user_uuid>",
  "type": "refresh",
  "exp": 1234567890
}
```

### 9.4 Protected Endpoint Authorization

All protected endpoints use a FastAPI `Depends(get_current_user)` dependency:

```
Request arrives with Authorization: Bearer <access_token>
  │
  ├─ Extract token from header
  ├─ Decode and verify signature with SECRET_KEY
  ├─ Check expiry
  ├─ Extract user UUID from sub claim
  ├─ Fetch user from DB
  └─ Inject user object into route handler
```

### 9.5 Security Configuration

| Parameter | Value |
|-----------|-------|
| Algorithm | HS256 |
| Access token TTL | 30 minutes |
| Refresh token TTL | 7 days |
| Password hash rounds | 12 (bcrypt) |
| Secret key source | `SECRET_KEY` env variable |
| Minimum password length | 8 characters |

---

## 10. API Specification

### Base URL
```
http://localhost:8000/api/v1
```

### 10.1 Authentication Endpoints

#### POST `/auth/register`

**Description:** Create a new user account.

**Request Body:**
```json
{
  "name": "Priya Sharma",
  "email": "priya@example.com",
  "password": "SecurePass123",
  "phone": "+919876543210"
}
```

**Success Response (201):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Priya Sharma",
  "email": "priya@example.com",
  "phone": "+919876543210",
  "created_at": "2026-05-06T14:30:00Z"
}
```

**Error Responses:**
- `409 Conflict` — Email already registered
- `422 Unprocessable Entity` — Validation failure

---

#### POST `/auth/login`

**Description:** Authenticate a user and receive JWT tokens.

**Request Body:**
```json
{
  "email": "priya@example.com",
  "password": "SecurePass123"
}
```

**Success Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Error Responses:**
- `401 Unauthorized` — Invalid credentials

---

### 10.2 User Endpoints

#### GET `/user/me`

**Description:** Retrieve the authenticated user's profile.  
**Auth Required:** Yes (`Bearer <access_token>`)

**Success Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Priya Sharma",
  "email": "priya@example.com",
  "phone": "+919876543210",
  "created_at": "2026-05-06T14:30:00Z"
}
```

---

### 10.3 Routing Endpoints

#### POST `/route/safest`

**Description:** Compute the safest route between two geographic coordinates using the safety-weighted graph traversal.  
**Auth Required:** Yes

**Request Body:**
```json
{
  "source_lat": 22.7196,
  "source_lng": 75.8577,
  "dest_lat": 22.7250,
  "dest_lng": 75.8650
}
```

**Success Response (200):**
```json
{
  "route_id": "a1b2c3d4-...",
  "safety_score": 0.82,
  "distance_meters": 1240.5,
  "estimated_minutes": 15,
  "path": {
    "type": "LineString",
    "coordinates": [
      [75.8577, 22.7196],
      [75.8590, 22.7205],
      [75.8620, 22.7230],
      [75.8650, 22.7250]
    ]
  },
  "risk_factors": {
    "crime_index": 0.15,
    "lighting_score": 0.80,
    "time_modifier": 0.05,
    "crowd_density": 0.70,
    "report_density": 0.10
  }
}
```

**Error Responses:**
- `400 Bad Request` — Source and destination are the same
- `404 Not Found` — No routable path exists
- `422 Unprocessable Entity` — Invalid coordinates

---

#### POST `/route/shortest`

**Description:** Compute the shortest route by pure distance (fallback mode). Safety scoring is skipped.  
**Auth Required:** Yes

**Request/Response:** Same structure as `/route/safest`, but `safety_score` reflects actual path safety computed post-hoc rather than as the optimization objective.

---

### 10.4 Safety Report Endpoints

#### POST `/report`

**Description:** Submit a new safety report at a given location.  
**Auth Required:** Yes

**Request Body:**
```json
{
  "latitude": 22.7200,
  "longitude": 75.8600,
  "report_type": "POOR_LIGHTING",
  "description": "Streetlights are off on this entire block after 9pm"
}
```

**`report_type` Enum Values:**
`HARASSMENT`, `ASSAULT`, `POOR_LIGHTING`, `UNSAFE_CROWD`, `INFRASTRUCTURE`, `OTHER`

**Success Response (201):**
```json
{
  "id": "b2c3d4e5-...",
  "user_id": "550e8400-...",
  "latitude": 22.7200,
  "longitude": 75.8600,
  "report_type": "POOR_LIGHTING",
  "description": "Streetlights are off on this entire block after 9pm",
  "created_at": "2026-05-06T21:15:00Z"
}
```

---

#### GET `/report/nearby`

**Description:** Retrieve all safety reports within a specified radius of a point.  
**Auth Required:** Yes

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `lat` | float | Yes | — | Center latitude |
| `lng` | float | Yes | — | Center longitude |
| `radius_meters` | int | No | 500 | Search radius in meters |
| `limit` | int | No | 50 | Max results |

**Success Response (200):**
```json
{
  "reports": [
    {
      "id": "b2c3d4e5-...",
      "latitude": 22.7200,
      "longitude": 75.8600,
      "report_type": "POOR_LIGHTING",
      "distance_meters": 123.4,
      "created_at": "2026-05-06T21:15:00Z"
    }
  ],
  "total": 1,
  "radius_meters": 500
}
```

---

### 10.5 SOS Endpoint

#### POST `/sos/trigger`

**Description:** Trigger an emergency SOS alert with the user's live location.  
**Auth Required:** Yes

**Request Body:**
```json
{
  "latitude": 22.7200,
  "longitude": 75.8600,
  "message": "I am being followed near the railway station"
}
```

**Success Response (200):**
```json
{
  "alert_id": "sos-uuid-...",
  "status": "DISPATCHED",
  "timestamp": "2026-05-06T22:00:00Z",
  "location": {
    "latitude": 22.7200,
    "longitude": 75.8600
  },
  "message": "Emergency services have been notified. Stay calm and move to a public area.",
  "nearest_safe_points": [
    {
      "name": "Indore Central Police Station",
      "latitude": 22.7180,
      "longitude": 75.8560,
      "distance_meters": 380
    }
  ]
}
```

---

## 11. Core Business Logic

### 11.1 Safety Scoring Engine

The safety score is a float in the range `[0.0, 1.0]`, where `1.0` is perfectly safe and `0.0` is maximally dangerous. It is composed of five weighted sub-scores:

#### Sub-Score Definitions

| Sub-Score | Weight | Source |
|-----------|--------|--------|
| `crime_index` | 0.30 | Seeded static crime zones + future API integration |
| `lighting_score` | 0.25 | Simulated (time-of-day proxy); future: IoT/satellite |
| `crowd_density` | 0.20 | Simulated; future: telecom density data |
| `report_density` | 0.15 | Count of `SafetyReport` entries within 100m radius |
| `time_modifier` | 0.10 | Hour-of-day risk curve |

#### Composite Score Formula

```
raw_score = (
    (1 - crime_index)       * 0.30 +
    lighting_score          * 0.25 +
    (1 - crowd_risk)        * 0.20 +
    (1 - report_density)    * 0.15 +
    (1 - time_modifier)     * 0.10
)

safety_score = clamp(raw_score, 0.0, 1.0)
```

#### Time Modifier Curve

| Hour Range | Risk Level | Modifier Value |
|------------|------------|----------------|
| 06:00 – 09:00 | Low | 0.10 |
| 09:00 – 18:00 | Minimal | 0.05 |
| 18:00 – 21:00 | Moderate | 0.20 |
| 21:00 – 00:00 | High | 0.50 |
| 00:00 – 06:00 | Very High | 0.70 |

#### Report Density Modifier

```
report_density_score = min(report_count_within_100m / 10.0, 1.0)
```

Up to 10 reports in a 100m radius pushes the risk to its maximum. This value is then inverted in the composite formula.

---

### 11.2 Route Computation Engine

#### Graph Representation

The routing system uses a **NetworkX directed weighted graph** (`DiGraph`).

- **Nodes** — geographic waypoints identified by `(latitude, longitude)` tuples
- **Edges** — road segments connecting adjacent nodes
- **Edge Weight** — `1.0 - safety_score` (lower safety → higher weight → path is avoided)

#### Graph Construction

1. Simulate a grid of waypoints around the bounding box of source and destination
2. Connect adjacent waypoints with directed edges
3. For each edge, query the `SafetyReport` table for nearby incidents
4. Compute a safety score per edge using the scoring engine
5. Assign `weight = 1.0 - safety_score` to each edge

#### Path Finding

- **Algorithm:** Dijkstra's shortest path (via `networkx.dijkstra_path`)
- **Weight Function:** Edge attribute `weight` (safety-inverted score)
- **Fallback:** A* with Euclidean heuristic if Dijkstra fails to converge
- **Output:** Ordered list of `(lat, lng)` coordinates serialized to GeoJSON LineString

#### Shortest Route (Fallback)

- Same graph construction
- Override edge weight with Haversine distance in meters
- Run Dijkstra on distance weight instead of safety weight
- Compute and attach safety score of the resulting path post-hoc

---

### 11.3 Dynamic Risk Simulation

The system includes modular risk simulation that can be replaced by real data sources without changing the interface:

#### Risk Modifier Interface

Each modifier is a callable that accepts `(latitude, longitude, timestamp)` and returns a float in `[0, 1]`:

```
TimeRiskModifier(lat, lng, ts)    → float  # based on hour of day
CrowdRiskModifier(lat, lng, ts)   → float  # simulated density curve
LightingModifier(lat, lng, ts)    → float  # proxy from time + zone type
CrimeZoneModifier(lat, lng, ts)   → float  # seeded static heat map
```

All modifiers implement a common `RiskModifier` protocol, making them interchangeable and testable in isolation.

---

## 12. Geospatial Support

### 12.1 GeoJSON Compliance

All route outputs conform to RFC 7946 GeoJSON:

```json
{
  "type": "LineString",
  "coordinates": [
    [longitude, latitude],
    [longitude, latitude]
  ]
}
```

Note: GeoJSON specifies coordinates as `[longitude, latitude]`, not the reverse. The API internally stores `(lat, lng)` but serializes to GeoJSON order.

### 12.2 PostGIS Usage

| Query Type | Method |
|-----------|--------|
| Nearby reports | `ST_DWithin(geog, ST_MakePoint(lng, lat)::geography, radius_meters)` |
| Spatial indexing | GIST index on computed geography column |
| Distance calculation | `ST_Distance(geog, target_geog)` |

### 12.3 Haversine Distance Utility

For in-process distance calculations (graph edge weights, bounding box computation), the system uses a pure-Python Haversine implementation:

```
d = 2R × arcsin(√(sin²(Δφ/2) + cos φ₁ × cos φ₂ × sin²(Δλ/2)))
```

where R = 6,371,000 meters (Earth's mean radius).

---

## 13. Performance Requirements

### 13.1 Async-First Design

Every I/O operation uses Python's `async/await`:
- Database queries via `asyncpg` + SQLAlchemy async session
- All FastAPI route handlers are `async def`
- No blocking calls permitted in the request path

### 13.2 Database Indexing Strategy

| Table | Index | Type | Purpose |
|-------|-------|------|---------|
| `users` | `email` | B-tree, unique | Login lookup |
| `safety_reports` | `(lat, lng)` geography | GIST | Proximity queries |
| `safety_reports` | `created_at` | B-tree DESC | Recent reports |
| `routes` | `user_id` | B-tree | User history |
| `locations` | `(user_id, timestamp)` | B-tree | Track sessions |

### 13.3 Graph Caching Strategy

For repeated routing requests in the same geographic bounding box, the system maintains an in-process LRU cache of graph objects keyed by bounding box hash. Cache TTL: 5 minutes. Maximum cache size: 50 graph objects.

### 13.4 Scalability Notes

- Stateless application layer — multiple instances behind a load balancer are supported
- Session state is stored in JWT tokens (no server-side sessions)
- Database connection pooling via SQLAlchemy's async pool (min: 5, max: 20 connections)

---

## 14. Error Handling Strategy

### 14.1 Standard Error Response

All error responses follow a consistent envelope:

```json
{
  "error": {
    "code": "ROUTE_NOT_FOUND",
    "message": "No safe route exists between the given coordinates",
    "detail": null
  }
}
```

### 14.2 HTTP Status Code Mapping

| Scenario | HTTP Code | Error Code |
|----------|-----------|------------|
| Successful creation | 201 | — |
| Successful retrieval | 200 | — |
| Validation failure | 422 | VALIDATION_ERROR |
| Unauthenticated | 401 | UNAUTHORIZED |
| Forbidden resource | 403 | FORBIDDEN |
| Resource not found | 404 | NOT_FOUND |
| Duplicate resource | 409 | CONFLICT |
| Server error | 500 | INTERNAL_ERROR |

### 14.3 Global Exception Handler

A FastAPI exception handler catches unhandled exceptions and returns a sanitized 500 response — never exposing stack traces to clients.

---

## 15. Logging & Observability

### 15.1 Log Format

Structured JSON logs emitted to stdout:

```json
{
  "timestamp": "2026-05-06T14:30:00.123Z",
  "level": "INFO",
  "module": "routing_service",
  "event": "route_computed",
  "user_id": "550e8400-...",
  "safety_score": 0.82,
  "duration_ms": 234
}
```

### 15.2 Log Levels

| Level | Usage |
|-------|-------|
| `DEBUG` | Graph construction steps, scoring sub-values |
| `INFO` | Route computed, report submitted, user registered |
| `WARNING` | Low safety score routes, repeated SOS triggers |
| `ERROR` | DB connection failures, JWT decode failures |
| `CRITICAL` | Application startup failures |

### 15.3 Request Middleware Logging

Every incoming request is logged with:
- Method + path
- Response status code
- Latency in milliseconds
- User ID if authenticated

---

## 16. CORS & Middleware

### 16.1 CORS Configuration

```python
origins = settings.ALLOWED_ORIGINS  # from .env, comma-separated
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
```

### 16.2 Middleware Stack (in order)

1. CORS Middleware
2. Request Logging Middleware (custom)
3. Trusted Host Middleware (production only)
4. GZip Middleware (for large route responses)

---

## 17. Seed Data & Testing

### 17.1 Seed Script (`scripts/seed.py`)

The seed script populates the database with:

| Entity | Count | Purpose |
|--------|-------|---------|
| Users | 5 | Test accounts with known credentials |
| Safety Reports | 50 | Spatially distributed across Indore city center |
| Locations | 20 | Simulated location pings |
| Routes | 10 | Pre-computed sample routes |

### 17.2 Seed User Credentials

| Email | Password | Role |
|-------|----------|------|
| `admin@saferoute.dev` | `Admin@1234` | Power user |
| `priya@saferoute.dev` | `Test@1234` | Regular user |
| `test@saferoute.dev` | `Test@1234` | Regular user |

### 17.3 Seed Report Distribution

Reports are seeded to simulate realistic risk clusters:
- High density around isolated zones (parks, underpasses) at night
- Low density in commercial areas
- Mixed report types across the city grid

---

## 18. Deployment & Run Instructions

### 18.1 Prerequisites

```
Python 3.11+
PostgreSQL 15+ with PostGIS extension
```

### 18.2 Setup Steps

```bash
# 1. Clone and navigate
git clone <repo_url>
cd saferoute

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL credentials and secret key

# 5. Enable PostGIS on your database
psql -U postgres -c "CREATE EXTENSION IF NOT EXISTS postgis;" saferoute_db

# 6. Run database migrations (create tables)
python -c "from app.db.base import Base; from app.db.session import engine; import asyncio; asyncio.run(Base.metadata.create_all(engine))"

# 7. Seed test data
python scripts/seed.py

# 8. Start the server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 18.3 Environment Variables (`.env.example`)

```env
# Database
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/saferoute_db

# Security
SECRET_KEY=your-256-bit-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173

# App
APP_ENV=development
LOG_LEVEL=INFO
```

### 18.4 API Documentation

Once running, interactive docs are available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

---

## 19. Dependencies — `requirements.txt`

```
fastapi==0.111.0
uvicorn[standard]==0.29.0
sqlalchemy[asyncio]==2.0.29
asyncpg==0.29.0
pydantic==2.7.1
pydantic-settings==2.2.1
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
networkx==3.3
geojson-pydantic==1.0.2
python-multipart==0.0.9
httpx==0.27.0
```

---

## 20. Future Roadmap

### Phase 2 — Real-Time Data Integration

| Feature | Description |
|---------|-------------|
| Crime API Integration | Connect to government open data APIs (NCRB, local police) |
| OpenStreetMap Import | Replace simulated grid with real OSM road networks via `osmnx` |
| Lighting Layer | Integrate satellite night-time luminosity data (NASA VIIRS) |
| Telecom Crowd Density | Partner with telecom providers for anonymized density feeds |

### Phase 3 — Platform Features

| Feature | Description |
|---------|-------------|
| Mobile Push Notifications | FCM/APNs integration for SOS alerts to guardians |
| Trusted Contacts | Allow users to designate emergency contacts |
| Route History | Full browsable route history with safety trend analysis |
| Heatmap API | Aggregate safety heatmap tile endpoint for frontend visualization |

### Phase 4 — Intelligence Layer

| Feature | Description |
|---------|-------------|
| ML Risk Model | Train on historical incident data to predict hotspots |
| Dynamic Weight Tuning | Admin UI to adjust scoring weights in production |
| Anomaly Detection | Alert when a zone's safety score drops sharply |

---

## 21. Constraints & Non-Negotiables

| Constraint | Requirement |
|-----------|-------------|
| Code Originality | All code must be original — no copy-paste from open-source repos |
| Async Compliance | Zero blocking I/O calls in the request path |
| Password Security | Passwords must never be stored or logged in any form |
| GeoJSON Compliance | All geographic outputs must be valid RFC 7946 GeoJSON |
| UUID Primary Keys | All primary keys must be UUID v4 — never sequential integers |
| Error Sanitization | Stack traces must never be returned to API clients |
| Environment Config | All secrets via environment variables — never hard-coded |
| Scalability | Stateless application layer to support horizontal scaling |
| Clean Architecture | Strict separation: routes → services → models; no business logic in route handlers |

---

*End of Product Requirements Document*

---

**Prepared by:** Product & Engineering  
**Review Cycle:** Before Sprint 1 Kickoff  
**Next Review Date:** June 2026
