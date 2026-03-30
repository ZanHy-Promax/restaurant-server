import axios from 'axios';
import { getConfig } from './config.js';
import useAuthStore from '../store/authStore.js';

const apiClient = axios.create();

apiClient.interceptors.request.use((req) => {
  const { API_URL } = getConfig();
  req.baseURL = API_URL;
  
  const token = useAuthStore.getState().token;
  if (token) {
    req.headers['Authorization'] = `Bearer ${token}`;
  }
  
  return req;
});

apiClient.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized. Logging out...');
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
