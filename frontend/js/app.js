class App {
  constructor() {
    this.map = null;
    this.user = null;
    this.init();
  }

  async init() {
    // Check auth
    if (!localStorage.getItem('saferoute_access_token')) {
      window.location.href = 'login.html';
      return;
    }

    try {
      this.user = await api.getProfile();
      document.getElementById('user-name').innerText = this.user.name;
    } catch (err) {
      console.error('Failed to load profile:', err);
    }

    // Init Map
    this.map = new SafeRouteMap('map');
    
    // Load nearby reports around default center
    this.loadNearbyReports(this.map.defaultCenter[0], this.map.defaultCenter[1]);
  }

  switchTab(tab) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`nav-${tab}`).classList.add('active');
    document.getElementById(`panel-${tab}`).classList.add('active');
    
    if (tab === 'report') {
      this.map.setClickMode('report');
    } else {
      this.map.setClickMode('dest');
    }
  }

  locateUser(type) {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        if (type === 'source') {
          this.updateSourceInput(lat, lng);
          this.map.setSource(lat, lng);
          this.map.map.setView([lat, lng], 14);
        } else if (type === 'report') {
          this.updateReportInput(lat, lng);
          this.map.map.setView([lat, lng], 16);
        }
      },
      () => {
        alert("Unable to retrieve your location");
      }
    );
  }

  updateSourceInput(lat, lng) {
    document.getElementById('route-source').value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  updateDestInput(lat, lng) {
    document.getElementById('route-dest').value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  updateReportInput(lat, lng) {
    document.getElementById('report-loc').value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  async calculateRoute(type = 'safest') {
    if (!this.map.sourcePoint || !this.map.destPoint) {
      alert("Please select both source and destination on the map.");
      return;
    }
    
    const src = this.map.sourcePoint;
    const dst = this.map.destPoint;
    
    try {
      const btnSafest = document.querySelector('button[onclick="app.calculateRoute(\'safest\')"]');
      const btnShortest = document.querySelector('button[onclick="app.calculateRoute(\'shortest\')"]');
      
      let res;
      if (type === 'safest') {
        btnSafest.innerHTML = '<i data-lucide="loader" class="spin"></i> Computing...';
        res = await api.getSafestRoute(src.lat, src.lng, dst.lat, dst.lng);
      } else {
        btnShortest.innerHTML = '<i data-lucide="loader" class="spin"></i> Computing...';
        res = await api.getShortestRoute(src.lat, src.lng, dst.lat, dst.lng);
      }
      
      this.map.drawRoute(res.path, type === 'safest');
      
      // Update UI
      const resultsDiv = document.getElementById('route-results');
      resultsDiv.classList.remove('hidden');
      document.getElementById('res-distance').innerText = `${(res.distance_meters / 1000).toFixed(2)} km`;
      document.getElementById('res-time').innerText = `${res.estimated_minutes} min`;
      
      const scoreBadge = document.getElementById('res-score');
      const pct = Math.round(res.safety_score * 100);
      scoreBadge.innerText = `${pct}% Safe`;
      scoreBadge.className = 'badge'; // reset
      if (pct > 70) scoreBadge.classList.add('badge-safe');
      else if (pct > 40) scoreBadge.classList.add('badge-warning');
      else scoreBadge.classList.add('badge-danger');
      
    } catch (err) {
      alert(err.message);
    } finally {
      // Reset buttons
      document.querySelector('button[onclick="app.calculateRoute(\'safest\')"]').innerHTML = '<i data-lucide="shield-check"></i> Find Safest Route';
      document.querySelector('button[onclick="app.calculateRoute(\'shortest\')"]').innerHTML = '<i data-lucide="map"></i> Find Shortest Route';
      lucide.createIcons();
    }
  }

  clearRoute() {
    this.map.clear();
    document.getElementById('route-source').value = '';
    document.getElementById('route-dest').value = '';
    document.getElementById('route-results').classList.add('hidden');
    document.getElementById('route-comparison').classList.add('hidden');
  }

  async compareRoutes() {
    if (!this.map.sourcePoint || !this.map.destPoint) {
      alert("Please select both source and destination on the map.");
      return;
    }
    
    const src = this.map.sourcePoint;
    const dst = this.map.destPoint;
    
    const btnCompare = document.querySelector('button[onclick="app.compareRoutes()"]');
    
    try {
      btnCompare.innerHTML = '<i data-lucide="loader" class="spin"></i> Comparing...';
      lucide.createIcons();
      
      const routes = await api.getAlternativeRoutes(src.lat, src.lng, dst.lat, dst.lng);
      
      const compList = document.getElementById('comparison-list');
      compList.innerHTML = '';
      
      routes.forEach((res, index) => {
        const pct = Math.round(res.safety_score * 100);
        let badgeClass = 'badge-danger';
        if (pct > 70) badgeClass = 'badge-safe';
        else if (pct > 40) badgeClass = 'badge-warning';
        
        const item = document.createElement('div');
        item.className = 'feature-card mb-2 cursor-pointer hover-glow';
        item.style.background = 'rgba(255,255,255,0.05)';
        item.innerHTML = `
          <div class="flex justify-between items-center">
            <div>
              <div class="font-medium">Option ${index + 1}</div>
              <div class="text-sm text-muted">${(res.distance_meters / 1000).toFixed(2)} km | ${res.estimated_minutes} min</div>
            </div>
            <span class="badge ${badgeClass}">${pct}% Safe</span>
          </div>
        `;
        
        item.onclick = () => {
          this.map.drawRoute(res.path, index === 0, index);
        };
        
        compList.appendChild(item);
      });
      
      document.getElementById('route-comparison').classList.remove('hidden');
      document.getElementById('route-results').classList.add('hidden');
      
      if (routes.length > 0) {
        this.map.drawRoute(routes[0].path, true, 0);
      }
      
    } catch (err) {
      alert(err.message);
    } finally {
      btnCompare.innerHTML = '<i data-lucide="layers"></i> Compare Routes';
      lucide.createIcons();
    }
  }

  async loadNearbyReports(lat, lng) {

    try {
      const res = await api.getNearbyReports(lat, lng, 5000);
      if (res.reports && res.reports.length > 0) {
        this.map.drawReports(res.reports);
      }
    } catch (err) {
      console.error("Could not load reports", err);
    }
  }

  async submitReport() {
    const loc = document.getElementById('report-loc').value;
    const type = document.getElementById('report-type').value;
    const desc = document.getElementById('report-desc').value;
    
    if (!loc) {
      alert("Please select a location for the report.");
      return;
    }
    
    const [latStr, lngStr] = loc.split(',');
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    
    try {
      await api.createReport(lat, lng, type, desc);
      alert("Report submitted successfully! Thank you for helping the community.");
      
      // Clear form
      document.getElementById('report-desc').value = '';
      this.loadNearbyReports(lat, lng);
    } catch (err) {
      alert(err.message);
    }
  }

  async triggerSOS() {
    if (!navigator.geolocation) {
      alert("Geolocation is needed for SOS!");
      return;
    }
    
    navigator.geolocation.getCurrentPosition(async (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      
      try {
        const res = await api.triggerSOS(lat, lng, "Emergency! Send help.");
        
        document.getElementById('sos-status').classList.remove('hidden');
        document.getElementById('sos-msg').innerText = res.message;
        
        const safePoint = res.nearest_safe_points && res.nearest_safe_points.length > 0 ? res.nearest_safe_points[0] : null;
        if (safePoint) {
          document.getElementById('sos-safe-point').innerText = `${safePoint.name} (${safePoint.distance_meters}m away)`;
        } else {
          document.getElementById('sos-safe-point').innerText = 'N/A';
        }
        
        this.map.showSOS(lat, lng, safePoint);
      } catch (err) {
        alert("Failed to trigger SOS: " + err.message);
      }
    }, () => {
      alert("Could not get location for SOS!");
    });
  }

  logout() {
    localStorage.removeItem('saferoute_access_token');
    window.location.href = 'login.html';
  }
}

// Initialize on load
window.onload = () => {
  window.app = new App();
};
