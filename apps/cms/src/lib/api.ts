import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { useAuthStore } from '@/store/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data.data.tokens;
          
          useAuthStore.getState().setTokens(accessToken, newRefreshToken);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, logout user
          useAuthStore.getState().logout();
          window.location.href = '/auth/login';
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token, logout user
        useAuthStore.getState().logout();
        window.location.href = '/auth/login';
      }
    }

    return Promise.reject(error);
  }
);

// API response wrapper
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Generic API methods
export const apiClient = {
  get: <T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> =>
    api.get(url, config).then((res) => res.data),

  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> =>
    api.post(url, data, config).then((res) => res.data),

  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> =>
    api.put(url, data, config).then((res) => res.data),

  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> =>
    api.patch(url, data, config).then((res) => res.data),

  delete: <T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> =>
    api.delete(url, config).then((res) => res.data),
};

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),

  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    organizationId?: string;
  }) => apiClient.post('/auth/register', data),

  logout: (refreshToken?: string) =>
    apiClient.post('/auth/logout', { refreshToken }),

  refreshToken: (refreshToken: string) =>
    apiClient.post('/auth/refresh', { refreshToken }),

  getProfile: () => apiClient.get('/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post('/auth/change-password', { currentPassword, newPassword }),
};

// Users API
export const usersApi = {
  getUsers: (params?: any) => apiClient.get('/users', { params }),
  getUser: (id: string) => apiClient.get(`/users/${id}`),
  createUser: (data: any) => apiClient.post('/users', data),
  updateUser: (id: string, data: any) => apiClient.put(`/users/${id}`, data),
  deleteUser: (id: string) => apiClient.delete(`/users/${id}`),
};

// Organizations API
export const organizationsApi = {
  getOrganizations: (params?: any) => apiClient.get('/organizations', { params }),
  getOrganization: (id: string) => apiClient.get(`/organizations/${id}`),
  createOrganization: (data: any) => apiClient.post('/organizations', data),
  updateOrganization: (id: string, data: any) => apiClient.put(`/organizations/${id}`, data),
};

// Assets API
export const assetsApi = {
  getAssets: (params?: any) => apiClient.get('/assets', { params }),
  getAsset: (id: string) => apiClient.get(`/assets/${id}`),
  uploadAsset: (formData: FormData) =>
    api.post('/assets/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((res) => res.data),
  updateAsset: (id: string, data: any) => apiClient.put(`/assets/${id}`, data),
  deleteAsset: (id: string) => apiClient.delete(`/assets/${id}`),
};

// Templates API
export const templatesApi = {
  getTemplates: (params?: any) => apiClient.get('/templates', { params }),
  getTemplate: (id: string) => apiClient.get(`/templates/${id}`),
  createTemplate: (data: any) => apiClient.post('/templates', data),
  updateTemplate: (id: string, data: any) => apiClient.put(`/templates/${id}`, data),
  deleteTemplate: (id: string) => apiClient.delete(`/templates/${id}`),
};

// Playlists API
export const playlistsApi = {
  getPlaylists: (params?: any) => apiClient.get('/playlists', { params }),
  getPlaylist: (id: string) => apiClient.get(`/playlists/${id}`),
  createPlaylist: (data: any) => apiClient.post('/playlists', data),
  updatePlaylist: (id: string, data: any) => apiClient.put(`/playlists/${id}`, data),
  deletePlaylist: (id: string) => apiClient.delete(`/playlists/${id}`),
};

// Devices API
export const devicesApi = {
  getDevices: (params?: any) => apiClient.get('/devices', { params }),
  getDevice: (id: string) => apiClient.get(`/devices/${id}`),
  createDevice: (data: any) => apiClient.post('/devices', data),
  updateDevice: (id: string, data: any) => apiClient.put(`/devices/${id}`, data),
  deleteDevice: (id: string) => apiClient.delete(`/devices/${id}`),
  sendCommand: (id: string, command: any) => apiClient.post(`/devices/${id}/commands`, command),
};

// Analytics API
export const analyticsApi = {
  getDashboard: (params?: any) => apiClient.get('/analytics/dashboard', { params }),
  getDeviceAnalytics: (params?: any) => apiClient.get('/analytics/devices', { params }),
  getContentAnalytics: (params?: any) => apiClient.get('/analytics/content', { params }),
  getReports: (params?: any) => apiClient.get('/analytics/reports', { params }),
};

export default api;