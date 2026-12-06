import apiClient from './apiClient';
import type { AuthUser, LoginResponse } from '@/types';
import {
  clearSession,
  getStoredUser,
  getToken,
  isAuthenticated,
  saveSession,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from './session';

export {
  clearSession,
  getStoredUser,
  getToken,
  isAuthenticated,
  saveSession,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
};

/** Gọi POST /auth/login */
export const login = async (email: string, password: string): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/auth/login', { email, password });
  return response.data;
};

/** Gọi POST /auth/register */
export const register = async (
  name: string,
  email: string,
  password: string
): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>('/auth/register', {
    name,
    email,
    password,
    confirmPassword: password,
  });
  return response.data;
};

/** Gọi GET /auth/me — lấy user hiện tại từ JWT */
export const getCurrentUser = async (): Promise<AuthUser> => {
  const response = await apiClient.get<AuthUser>('/auth/me');
  return response.data;
};

/** Gọi PATCH /users/me — cập nhật tên hiển thị của user hiện tại */
export const updateProfile = async (name: string): Promise<AuthUser> => {
  const response = await apiClient.patch<AuthUser>('/users/me', { name });
  return response.data;
};

/** Lấy message lỗi từ response của NestJS để hiển thị cho người dùng */
export const getAuthErrorMessage = (
  error: unknown,
  fallback = 'Đăng nhập thất bại. Vui lòng thử lại.'
): string => {
  const response = (error as { response?: { data?: { message?: unknown } } })?.response;
  const message = response?.data?.message;

  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message.length > 0) return String(message[0]);
  if (error instanceof Error && error.message) return error.message;

  return fallback;
};
