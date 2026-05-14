# SafeRoute: Comprehensive Project Overview

## 1. What is SafeRoute?
SafeRoute is a modern, full-stack web application designed to prioritize pedestrian safety. Unlike standard navigation apps (like Google Maps) that only optimize for the shortest time or distance, SafeRoute calculates the **safest** possible path from Point A to Point B. It does this by crowdsourcing real-time safety data from its community.

## 2. How We Built It (The Tech Stack)
We transitioned from a planned mobile app to a highly responsive, cloud-connected web application. 

### **The Backend (The Brain)**
* **Framework:** Python FastAPI. It provides blazing-fast, asynchronous API endpoints.
* **Database:** Supabase (Cloud PostgreSQL). We use this to store everything in the cloud.
* **Geospatial Engine:** PostGIS. A powerful database extension that allows us to perform complex geographical queries (e.g., "find all crime reports within 50 meters of this specific road").
* **Security:** Native `bcrypt` for password hashing and JWT (JSON Web Tokens) for secure, stateless user sessions.

### **The Frontend (The Interface)**
* **Core:** Pure HTML, Vanilla CSS, and JavaScript. By keeping it vanilla, the app remains extremely lightweight and fast.
* **Design System:** We implemented a modern, premium **Glassmorphism** dark mode aesthetic. This includes semi-transparent blurred panels, vibrant accent colors, and smooth micro-animations.
* **Mapping:** **Leaflet.js** using CartoDB Dark Matter tiles. This renders the interactive map, displays user location, renders custom markers, and draws the route polylines.

---

## 3. Core Features & How They Work

### A. Community Safety Reporting
Users can drop a pin on the map to report an incident or an environmental factor.
* **How it works:** When a user clicks "Submit Report", the frontend sends the exact Latitude and Longitude to the backend. The backend stores this in the Supabase database using PostGIS `Geometry(Point, 4326)` columns. 
* **Data Types:** Reports include both negative factors (poor lighting, suspicious activity, hazards) and positive factors (security presence, good lighting).

### B. Emergency SOS
* **How it works:** A high-priority panic button. When pressed, the frontend immediately grabs the user's HTML5 Geolocation and fires a critical alert to the backend, which registers a high-severity SOS event at that exact coordinate.

### C. Authentication System
* **How it works:** Users register via the frontend. The backend hashes their password using `bcrypt` (truncating at 72 bytes for extreme stability) and stores the user. Upon login, the backend issues a JWT Token, which the frontend saves in the browser's `localStorage` and attaches to all future API requests for authorization.

---

## 4. Deep Dive: How the Route Finding Works

The most complex and vital part of SafeRoute is the routing engine. Here is exactly how it decides where you should walk:

### **Step 1: Graph Representation**
To a computer, a city map is just a mathematical "Graph". 
* **Nodes (Points):** Intersections or turns on a street.
* **Edges (Lines):** The physical roads connecting the intersections.
We use a Python library called **NetworkX** to build and traverse this graph.

### **Step 2: The "Shortest" Route vs. The "Safest" Route**
Every edge (road) on the graph has a "Weight" or "Cost". Pathfinding algorithms (like Dijkstra's or A* algorithm) always try to find the path with the **lowest total cost**.

* **Finding the Shortest Route:** 
  The algorithm sets the cost of every road to its physical length in meters. It then finds the path with the lowest distance. Simple mathematics.

* **Finding the Safest Route:**
  To find the safest route, we manipulate the "Cost" of the roads based on community data.
  1. **Geospatial Query:** The backend asks PostGIS: *"Find all safety reports within 50 meters of this road."*
  2. **Scoring:** The system assigns a mathematical score to the road. 
     * *Positive reports* (e.g., police presence, well-lit street) **decrease** the cost of the road.
     * *Negative reports* (e.g., robbery, dark alley) drastically **increase** the cost of the road.
  3. **Pathfinding:** The algorithm runs again. Because the dangerous roads now have a massively high "cost", the algorithm naturally avoids them, taking detours through streets that have lower (safer) costs.

### **Step 3: Rendering to the User**
Once NetworkX calculates the safest path, the backend converts that path into a **GeoJSON LineString** (a standard format for drawing lines on maps). This data is sent back to the frontend, where Leaflet.js paints the glowing blue or green line right onto the dark map!

---

## 5. Project Timeline Summary
1. **Initial Setup:** Configured FastAPI, SQLAlchemy, and local environment.
2. **Frontend UI/UX:** Built the glassmorphism dashboard, integrated Leaflet maps, and wired up API modules.
3. **Database Migration:** Switched from a failing local PostgreSQL setup to a stable, cloud-hosted Supabase database.
4. **Security Fixes:** Resolved deep compatibility bugs between Windows, Python 3.11, and `passlib`/`bcrypt` to ensure flawless user registration.
5. **Final Integration:** Successfully connected the frontend to the backend API over specific CORS boundaries (Frontend: Port 3000, Backend: Port 8000).
