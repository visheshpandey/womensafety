const API_BASE_URL = 'http://localhost:8000/api/v1';

const api = {
  // Helpers
  getAuthHeaders() {
    const token = localStorage.getItem('saferoute_access_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  },

  async handleResponse(res) {
    if (res.status === 401) {
      localStorage.removeItem('saferoute_access_token');
      window.location.href = 'login.html';
      throw new Error('Unauthorized. Please log in again.');
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'An error occurred');
    }
    return data;
  },

  // Auth
  async login(email, password) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return this.handleResponse(res);
  },

  async register(name, email, password, phone) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone })
    });
    return this.handleResponse(res);
  },

  async getProfile() {
    const res = await fetch(`${API_BASE_URL}/user/me`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(res);
  },

  // Routing
  async getSafestRoute(source_lat, source_lng, dest_lat, dest_lng) {
    const res = await fetch(`${API_BASE_URL}/route/safest`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ source_lat, source_lng, dest_lat, dest_lng })
    });
    return this.handleResponse(res);
  },

  async getShortestRoute(source_lat, source_lng, dest_lat, dest_lng) {
    const res = await fetch(`${API_BASE_URL}/route/shortest`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ source_lat, source_lng, dest_lat, dest_lng })
    });
    return this.handleResponse(res);
  },

  async getAlternativeRoutes(source_lat, source_lng, dest_lat, dest_lng) {
    const res = await fetch(`${API_BASE_URL}/route/alternatives`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ source_lat, source_lng, dest_lat, dest_lng })
    });
    return this.handleResponse(res);
  },


  // Reports
  async getNearbyReports(lat, lng, radius_meters = 2000) {
    const res = await fetch(`${API_BASE_URL}/report/nearby?lat=${lat}&lng=${lng}&radius_meters=${radius_meters}`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(res);
  },

  async createReport(latitude, longitude, report_type, description) {
    const res = await fetch(`${API_BASE_URL}/report`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ latitude, longitude, report_type, description })
    });
    return this.handleResponse(res);
  },

  // SOS
  async triggerSOS(latitude, longitude, message) {
    const res = await fetch(`${API_BASE_URL}/sos/trigger`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ latitude, longitude, message })
    });
    return this.handleResponse(res);
  }
};
