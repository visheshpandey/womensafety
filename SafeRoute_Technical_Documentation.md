# SafeRoute: Technical Documentation

This document explains the technology stack, APIs, database architecture, and how everything works together in the SafeRoute application.

---

## 1. Technology Stack

### Frontend
- **HTML5 & CSS3**: Core structure and custom styling. We use a glassmorphic design system (semi-transparent backgrounds, blurs) for a modern, premium feel.
- **JavaScript (Vanilla)**: All client-side logic is written in pure JavaScript (no heavy frameworks like React or Vue) to keep it fast and lightweight.
- **Leaflet.js**: An open-source JavaScript library for mobile-friendly interactive maps. It handles the map rendering, tile loading, markers, and drawing the route paths.
- **Lucide Icons**: Used for clean, modern SVG icons across the interface.

### Backend
- **Python 3.11**: The core programming language.
- **FastAPI**: A modern, fast (high-performance) web framework for building APIs with Python. It handles request routing, validation, and documentation.
- **SQLAlchemy**: The Python SQL Toolkit and Object Relational Mapper (ORM). It allows us to interact with the database using Python objects instead of writing raw SQL.
- **GeoAlchemy2**: Extends SQLAlchemy to support spatial data types and operations provided by PostGIS.
- **Httpx**: An async HTTP client used to make calls to external APIs (like OSRM).
- **NetworkX**: A Python library for the creation, manipulation, and study of the structure, dynamics, and functions of complex networks (used for fallback grid routing).

---

## 2. Database & Connection

### Database: Supabase (PostgreSQL + PostGIS)
We use **Supabase** as our database provider. Under the hood, Supabase is a full **PostgreSQL** database.
- **PostGIS Extension**: This is the most critical part. PostGIS adds support for geographic objects to PostgreSQL. It allows us to run location-based queries, such as "find all incidents within 50 meters of this street."

### Database Connection
- The backend connects to the Supabase PostgreSQL database using an asynchronous driver (`asyncpg`) via SQLAlchemy.
- Connection details are stored in the `.env` file (Database URL).
- The system uses connection pooling to handle multiple requests efficiently.

---

## 3. APIs Used

### OSRM (Open Source Routing Machine)
- **Purpose**: To get the geometry of real streets.
- **How it works**: When you request a route, the backend sends the source and destination coordinates to OSRM. OSRM returns a list of coordinates that trace the actual roads and walking paths.
- **Endpoint**: `http://router.project-osrm.org/route/v1/walking/...`

### SafeRoute Internal API
The backend exposes several endpoints that the frontend calls:
- `/api/v1/auth/`: Login and Registration.
- `/api/v1/route/safest`: Returns the safest route.
- `/api/v1/route/alternatives`: Returns 2-3 alternative routes for comparison.
- `/api/v1/report/`: To submit and fetch safety reports.
- `/api/v1/sos/`: To trigger emergency SOS.

---

## 4. How Everything Works (The Flow)

Here is what happens when you use the app:

### A. Loading the Map
1. The user opens the app. The frontend (`map.js`) initializes a Leaflet map centered on a default location or the user's current location.
2. The frontend calls the `/api/v1/report/nearby` endpoint to fetch safety reports in the visible area and draws them as markers on the map.

### B. Calculating a Route
1. The user selects a source and destination.
2. The frontend calls the backend `/api/v1/route/alternatives` (or `/safest`).
3. **Backend Processing**:
   - The backend calls **OSRM** to get the real street path between the points.
   - The backend breaks the path into small segments.
   - For each segment, the backend queries the database (via **PostGIS**) to check for safety reports nearby.
   - It calculates a safety score (0.0 to 1.0) for each segment based on reports, time of day, lighting, etc.
   - It aggregates these scores to give the route an overall safety percentage.
4. The backend returns a **GeoJSON FeatureCollection** to the frontend containing all segments and their risk properties.

### C. Rendering the Result
1. The frontend receives the routes.
2. If comparing, it draws the paths with distinct colors (Green = Safest, Yellow = Option 2, Red = Option 3).
3. If viewing a single route, it can color individual segments based on risk (Green for safe parts, Red for risky parts).
4. The user can see the distance and estimated time (calculated at 5 km/h walking speed).
