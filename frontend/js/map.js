class SafeRouteMap {
  constructor(containerId) {
    // Default to Indore, India per PRD
    this.defaultCenter = [22.7196, 75.8577];
    this.map = L.map(containerId).setView(this.defaultCenter, 13);
    
    // Add CartoDB Dark Matter base map for a premium dark look
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(this.map);

    this.routeLayer = null;
    this.markersLayer = L.layerGroup().addTo(this.map);
    
    // Icons
    this.icons = {
      source: L.divIcon({ className: 'custom-icon source-icon', html: '<div style="background:#8b5cf6; width:16px; height:16px; border-radius:50%; border:2px solid #fff; box-shadow: 0 0 10px #8b5cf6;"></div>' }),
      dest: L.divIcon({ className: 'custom-icon dest-icon', html: '<div style="background:#ec4899; width:16px; height:16px; border-radius:50%; border:2px solid #fff; box-shadow: 0 0 10px #ec4899;"></div>' }),
      report: L.divIcon({ className: 'custom-icon report-icon', html: '<div style="background:#f59e0b; width:12px; height:12px; border-radius:50%; border:2px solid #fff; box-shadow: 0 0 10px #f59e0b;"></div>' }),
      sos: L.divIcon({ className: 'custom-icon sos-icon', html: '<div style="background:#ef4444; width:20px; height:20px; border-radius:50%; border:2px solid #fff; box-shadow: 0 0 15px #ef4444; animation: pulse-danger 2s infinite;"></div>' })
    };

    // State
    this.sourcePoint = null;
    this.destPoint = null;
    this.clickMode = 'dest'; // 'source', 'dest', or 'report'
    
    this.map.on('click', this.onMapClick.bind(this));
  }

  setClickMode(mode) {
    this.clickMode = mode;
  }

  onMapClick(e) {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;
    
    if (this.clickMode === 'dest') {
      this.destPoint = { lat, lng };
      this.updatePoints();
      if (window.app) window.app.updateDestInput(lat, lng);
    } else if (this.clickMode === 'source') {
      this.sourcePoint = { lat, lng };
      this.updatePoints();
      if (window.app) window.app.updateSourceInput(lat, lng);
      this.clickMode = 'dest'; // reset to default
    } else if (this.clickMode === 'report') {
      if (window.app) window.app.updateReportInput(lat, lng);
    }
  }

  setSource(lat, lng) {
    this.sourcePoint = { lat, lng };
    this.updatePoints();
  }

  setDest(lat, lng) {
    this.destPoint = { lat, lng };
    this.updatePoints();
  }

  updatePoints() {
    this.markersLayer.clearLayers();
    if (this.sourcePoint) {
      L.marker([this.sourcePoint.lat, this.sourcePoint.lng], { icon: this.icons.source }).addTo(this.markersLayer).bindPopup('Origin');
    }
    if (this.destPoint) {
      L.marker([this.destPoint.lat, this.destPoint.lng], { icon: this.icons.dest }).addTo(this.markersLayer).bindPopup('Destination');
    }
  }

  drawRoute(geojson, isSafest = true, routeIndex = null) {
    if (this.routeLayer) {
      this.map.removeLayer(this.routeLayer);
    }
    
    let getColor;
    
    if (routeIndex !== null) {
      // Use solid color for the entire route based on index to distinguish alternatives
      const colors = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6'];
      const color = colors[routeIndex] || '#3b82f6';
      getColor = () => color;
    } else {
      // Use segment-based coloring based on risk
      getColor = (feature) => {
        if (feature.properties && feature.properties.risk) {
          if (feature.properties.risk === 'high') return '#ef4444'; // Red
          if (feature.properties.risk === 'medium') return '#f59e0b'; // Yellow/Orange
          if (feature.properties.risk === 'low') return '#10b981'; // Green
        }
        return isSafest ? '#10b981' : '#3b82f6'; // Fallback
      };
    }
    
    this.routeLayer = L.geoJSON(geojson, {
      style: function(feature) {
        return {
          color: getColor(feature),
          weight: 6,
          opacity: 0.9,
          lineCap: 'round',
          lineJoin: 'round'
        };
      }
    }).addTo(this.map);
    
    // Removed glow effect to prevent blurriness as requested
    
    this.map.fitBounds(L.geoJSON(geojson).getBounds(), { padding: [50, 50] });
  }



  drawReports(reports) {
    reports.forEach(report => {
      L.marker([report.latitude, report.longitude], { icon: this.icons.report })
        .addTo(this.map) // don't clear these on clearLayers
        .bindPopup(`<b>${report.report_type}</b><br>${report.description || 'No description'}<br><small>${new Date(report.created_at).toLocaleString()}</small>`);
    });
  }

  showSOS(lat, lng, safePoint) {
    this.map.setView([lat, lng], 16);
    L.marker([lat, lng], { icon: this.icons.sos }).addTo(this.markersLayer).bindPopup('<b>SOS Triggered Here</b>').openPopup();
    
    if (safePoint) {
      L.marker([safePoint.latitude, safePoint.longitude], { icon: this.icons.safe })
        .addTo(this.markersLayer)
        .bindPopup(`<b>Nearest Safe Point:</b> ${safePoint.name}`);
        
      // Draw line to safe point
      L.polyline([[lat, lng], [safePoint.latitude, safePoint.longitude]], {
        color: '#f59e0b',
        dashArray: '10, 10',
        weight: 3
      }).addTo(this.markersLayer);
    }
  }

  clear() {
    if (this.routeLayer) this.map.removeLayer(this.routeLayer);
    this.markersLayer.clearLayers();
    this.sourcePoint = null;
    this.destPoint = null;
  }
}
