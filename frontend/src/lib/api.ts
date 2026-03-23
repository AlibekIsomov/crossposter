import axios from 'axios';

const api = axios.create({
  baseURL: '', // Proxy configured in vite.config.ts
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the JWT token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (data: { email: string; password: string }) => api.post('/api/auth/login', data),
  register: (data: { email: string; password: string }) => api.post('/api/auth/register', data),
};

export const postsApi = {
  getAll: () => api.get('/api/posts'),
  getOne: (id: string) => api.get(`/api/posts/${id}`),
  create: (data: FormData) =>
    api.post('/api/posts', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const platformsApi = {
  getConnected: () => api.get('/api/platforms'),
  // platformId is required – backend uses it to fetch the right credentials
  getTargets: (platformId: string) =>
    api.get('/api/platforms/targets', { params: { id: platformId } }),
  connect: (data: { type: string; name: string; credentials: Record<string, string> }) =>
    api.post('/api/platforms', data),
  disconnect: (id: string) => api.delete(`/api/platforms/${id}`),
};

export default api;
