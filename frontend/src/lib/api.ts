import axios from 'axios';

const api = axios.create({
  baseURL: '', // Uses proxy set in vite.config.ts
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (data: any) => api.post('/api/auth/login', data),
  register: (data: any) => api.post('/api/auth/register', data),
};

export const postsApi = {
  getAll: () => api.get('/api/posts'),
  getOne: (id: string) => api.get(`/api/posts/${id}`),
  create: (data: FormData) => api.post('/api/posts', data, {
    headers: { 'Content-Type': 'multipart/form-data' } // For media uploads
  }),
};

export const platformsApi = {
  getConnected: () => api.get('/api/platforms'),
  getTargets: () => api.get('/api/platforms/targets'),
  connect: (data: any) => api.post('/api/platforms', data),
  disconnect: (id: string) => api.delete(`/api/platforms/${id}`),
};

export default api;
