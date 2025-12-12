import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to include the token and dynamic Kong URL
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    const activeConnectorUrl = localStorage.getItem('activeConnectorUrl');
    if (activeConnectorUrl) {
      config.headers['X-Kong-Admin-URL'] = activeConnectorUrl;
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

export default client;
