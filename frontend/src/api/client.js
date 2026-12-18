import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = (localStorage.getItem('geoplanet_inventory_token') || localStorage.getItem('velocehr_token'));
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const companyId = (localStorage.getItem('geoplanet_inventory_company_id') || localStorage.getItem('velocehr_company_id'));
  if (companyId) {
    config.headers['X-Company-Id'] = companyId;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('geoplanet_inventory_token'); localStorage.removeItem('velocehr_token');
      window.dispatchEvent(new Event('velocehr:unauthorized'));
    }
    const message =
      error?.response?.data?.message || error?.message || 'An unexpected error occurred.';
    return Promise.reject(new Error(message));
  }
);
