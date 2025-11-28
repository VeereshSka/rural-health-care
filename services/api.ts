/**
 * API Service - Connects React frontend to Flask backend
 */

const API_BASE_URL = 'http://localhost:5000/api';

// Helper function for API calls
async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  // Add auth token if available
  const token = localStorage.getItem('authToken');
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'API Error' }));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// ============ PATIENTS API ============
export const patientsApi = {
  getAll: (search?: string) => 
    apiCall<any[]>(`/patients${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  
  getById: (id: string) => 
    apiCall<any>(`/patients/${id}`),
  
  create: (data: any) => 
    apiCall<any>('/patients', { method: 'POST', body: JSON.stringify(data) }),
  
  update: (id: string, data: any) => 
    apiCall<any>(`/patients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  delete: (id: string) => 
    apiCall<any>(`/patients/${id}`, { method: 'DELETE' }),
  
  updateVitals: (id: string, vitals: any) => 
    apiCall<any>(`/patients/${id}/vitals`, { method: 'PUT', body: JSON.stringify(vitals) }),
  
  addDiagnosis: (id: string, diagnosis: any) => 
    apiCall<any>(`/patients/${id}/diagnosis`, { method: 'POST', body: JSON.stringify(diagnosis) }),
  
  getStats: () => 
    apiCall<any>('/patients/stats'),
};

// ============ DOCTORS API ============
export const doctorsApi = {
  getAll: (params?: { search?: string; specialty?: string; status?: string; location?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append('search', params.search);
    if (params?.specialty) searchParams.append('specialty', params.specialty);
    if (params?.status) searchParams.append('status', params.status);
    if (params?.location) searchParams.append('location', params.location);
    const query = searchParams.toString();
    return apiCall<any[]>(`/doctors${query ? `?${query}` : ''}`);
  },
  
  getById: (id: string) => 
    apiCall<any>(`/doctors/${id}`),
  
  create: (data: any) => 
    apiCall<any>('/doctors', { method: 'POST', body: JSON.stringify(data) }),
  
  update: (id: string, data: any) => 
    apiCall<any>(`/doctors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  delete: (id: string) => 
    apiCall<any>(`/doctors/${id}`, { method: 'DELETE' }),
  
  updateStatus: (id: string, status: string) => 
    apiCall<any>(`/doctors/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  
  getSpecialties: () => 
    apiCall<string[]>('/doctors/specialties'),
  
  getLocations: () => 
    apiCall<string[]>('/doctors/locations'),
  
  getStats: () => 
    apiCall<any>('/doctors/stats'),
};

// ============ APPOINTMENTS API ============
export const appointmentsApi = {
  getAll: (params?: { status?: string; date?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.date) searchParams.append('date', params.date);
    const query = searchParams.toString();
    return apiCall<any[]>(`/appointments${query ? `?${query}` : ''}`);
  },
  
  getById: (id: string) => 
    apiCall<any>(`/appointments/${id}`),
  
  create: (data: any) => 
    apiCall<any>('/appointments', { method: 'POST', body: JSON.stringify(data) }),
  
  update: (id: string, data: any) => 
    apiCall<any>(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  delete: (id: string) => 
    apiCall<any>(`/appointments/${id}`, { method: 'DELETE' }),
  
  updateStatus: (id: string, status: string) => 
    apiCall<any>(`/appointments/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  
  getToday: () => 
    apiCall<any[]>('/appointments/today'),
  
  getStats: () => 
    apiCall<any>('/appointments/stats'),
};

// ============ PHARMACY API ============
export const pharmacyApi = {
  getAll: (params?: { search?: string; location?: string; stockStatus?: string; category?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append('search', params.search);
    if (params?.location) searchParams.append('location', params.location);
    if (params?.stockStatus) searchParams.append('stockStatus', params.stockStatus);
    if (params?.category) searchParams.append('category', params.category);
    const query = searchParams.toString();
    return apiCall<any[]>(`/pharmacy${query ? `?${query}` : ''}`);
  },
  
  getById: (id: string) => 
    apiCall<any>(`/pharmacy/${id}`),
  
  create: (data: any) => 
    apiCall<any>('/pharmacy', { method: 'POST', body: JSON.stringify(data) }),
  
  update: (id: string, data: any) => 
    apiCall<any>(`/pharmacy/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  delete: (id: string) => 
    apiCall<any>(`/pharmacy/${id}`, { method: 'DELETE' }),
  
  updateStock: (id: string, action: 'set' | 'add' | 'subtract', amount: number) => 
    apiCall<any>(`/pharmacy/${id}/stock`, { method: 'PUT', body: JSON.stringify({ action, amount }) }),
  
  getCategories: () => 
    apiCall<string[]>('/pharmacy/categories'),
  
  getLocations: () => 
    apiCall<string[]>('/pharmacy/locations'),
  
  getStats: () => 
    apiCall<any>('/pharmacy/stats'),
  
  getExpiring: () => 
    apiCall<any[]>('/pharmacy/expiring'),
};

// ============ AUTH API ============
export const authApi = {
  login: async (email: string, password: string) => {
    const response = await apiCall<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('authToken', response.token);
    return response;
  },
  
  register: (data: { email: string; password: string; name: string; phone?: string }) => 
    apiCall<any>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  
  getProfile: () => 
    apiCall<any>('/auth/profile'),
  
  updateProfile: (data: any) => 
    apiCall<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  
  getUsers: () => 
    apiCall<any[]>('/auth/users'),
  
  logout: () => {
    localStorage.removeItem('authToken');
  },
  
  isAuthenticated: () => !!localStorage.getItem('authToken'),
};

// ============ AI SERVICES API ============
export const aiApi = {
  getDiagnosis: (symptoms: string) => 
    apiCall<any[]>('/ai/diagnosis', { method: 'POST', body: JSON.stringify({ symptoms }) }),
  
  getPrognosis: (data: { symptoms: string; vitals: any; age: number; gender: string }) => 
    apiCall<any>('/ai/prognosis', { method: 'POST', body: JSON.stringify(data) }),
  
  getCityFromCoords: (latitude: number, longitude: number) => 
    apiCall<{ city: string }>('/ai/city-from-coords', { 
      method: 'POST', 
      body: JSON.stringify({ latitude, longitude }) 
    }),
  
  getAddressFromCoords: (latitude: number, longitude: number) => 
    apiCall<{ address: string }>('/ai/address-from-coords', { 
      method: 'POST', 
      body: JSON.stringify({ latitude, longitude }) 
    }),
  
  findNearbyFacilities: (condition: string, location: { latitude: number; longitude: number }) => 
    apiCall<any[]>('/ai/nearby-facilities', { 
      method: 'POST', 
      body: JSON.stringify({ condition, location }) 
    }),
};

// ============ DASHBOARD API ============
export const dashboardApi = {
  getStats: () => 
    apiCall<any>('/dashboard/stats'),
  
  getAdmissionTrends: (period: 'Weekly' | 'Monthly') => 
    apiCall<any[]>(`/dashboard/admissions?period=${period}`),
  
  getRecentPatients: (limit?: number) => 
    apiCall<any[]>(`/dashboard/recent-patients${limit ? `?limit=${limit}` : ''}`),
  
  getTodayAppointments: () => 
    apiCall<any[]>('/dashboard/today-appointments'),
  
  getCriticalPatients: () => 
    apiCall<any[]>('/dashboard/critical-patients'),
  
  getLocationStats: () => 
    apiCall<any>('/dashboard/location-stats'),
};

// ============ LOCATION SERVICE (Using free reverse geocoding - OpenStreetMap) ============
export const locationApi = {
  // Use OpenStreetMap Nominatim for FREE reverse geocoding (no API key needed)
  getCityFromCoords: async (latitude: number, longitude: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`,
        {
          headers: {
            'User-Agent': 'RuralHealthCare/1.0'
          }
        }
      );
      
      if (!response.ok) throw new Error('Geocoding failed');
      
      const data = await response.json();
      
      // Extract city from the response
      const city = data.address?.city || 
                   data.address?.town || 
                   data.address?.village ||
                   data.address?.county ||
                   data.address?.state_district ||
                   'Unknown Location';
      
      // Normalize Karnataka city names
      const normalizedCity = city.toLowerCase();
      if (normalizedCity.includes('mangal') || normalizedCity.includes('mangaluru')) {
        return 'Mangalore';
      }
      if (normalizedCity.includes('shivamogga') || normalizedCity.includes('shimoga')) {
        return 'Shivamogga';
      }
      if (normalizedCity.includes('bangalore') || normalizedCity.includes('bengaluru')) {
        return 'Bangalore';
      }
      if (normalizedCity.includes('mysore') || normalizedCity.includes('mysuru')) {
        return 'Mysore';
      }
      
      return city;
    } catch (error) {
      console.error('Error getting city from coordinates:', error);
      return 'Unknown Location';
    }
  },
  
  getAddressFromCoords: async (latitude: number, longitude: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
        {
          headers: {
            'User-Agent': 'RuralHealthCare/1.0'
          }
        }
      );
      
      if (!response.ok) throw new Error('Geocoding failed');
      
      const data = await response.json();
      return data.display_name || 'Address not found';
    } catch (error) {
      console.error('Error getting address:', error);
      return 'Address not found';
    }
  },

  getCoordsFromName: async (query: string): Promise<{ latitude: number; longitude: number } | null> => {
    if (!query?.trim()) return null;
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
        {
          headers: {
            'User-Agent': 'RuralHealthCare/1.0',
          },
        }
      );
      if (!response.ok) throw new Error('Forward geocoding failed');
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        const hit = data[0];
        return {
          latitude: parseFloat(hit.lat),
          longitude: parseFloat(hit.lon),
        };
      }
      return null;
    } catch (error) {
      console.error('Error resolving coordinates from query:', error);
      return null;
    }
  },

  // Get current user position
  getCurrentPosition: (): Promise<{latitude: number; longitude: number}> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => reject(error),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }
};

// Health check with fallback handling
export const healthCheck = async (): Promise<boolean> => {
  try {
    await apiCall<{ status: string; message: string }>('/health');
    return true;
  } catch {
    return false;
  }
};

export default {
  patients: patientsApi,
  doctors: doctorsApi,
  appointments: appointmentsApi,
  pharmacy: pharmacyApi,
  auth: authApi,
  ai: aiApi,
  dashboard: dashboardApi,
  location: locationApi,
  healthCheck,
};
