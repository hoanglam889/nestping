import axios from 'axios';
import { clearSession, getToken } from './session';

// Tự động nhận diện domain đang chạy
const hostname = window.location.hostname;

// Nếu deploy lên duckdns thì trỏ về api của duckdns, còn lại trỏ về cổng 3001 của backend trên cùng hostname (VPS đã dùng cổng 3000 cho dịch vụ khác)
export const BASE_URL = hostname.includes('duckdns.org')
  ? 'https://nestping-api.duckdns.org' // Domain backend khi deploy (thay theo tên của bạn)
  : `http://${hostname}:3001`;

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
//  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: tự động gắn access token vào mọi request
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: token hết hạn / không hợp lệ (401) thì xoá session và đưa user về trang login
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url ?? '');

    if (status === 401 && !requestUrl.includes('/auth/login')) {
      clearSession();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;