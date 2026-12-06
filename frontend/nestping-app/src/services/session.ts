import type { AuthUser } from '@/types';

/** Key lưu JWT trong localStorage (tạm thời cho MVP) */
export const TOKEN_STORAGE_KEY = 'token';
/** Key lưu thông tin user trong localStorage */
export const USER_STORAGE_KEY = 'nestping_user';

/**
 * Lấy access token từ storage.
 * Ưu tiên localStorage (đăng nhập "Remember me"), fallback sang sessionStorage.
 */
export const getToken = (): string | null =>
  localStorage.getItem(TOKEN_STORAGE_KEY) ?? sessionStorage.getItem(TOKEN_STORAGE_KEY);

/** Lưu token + thông tin user vào storage */
export const saveSession = (accessToken: string, user: AuthUser, persist = true): void => {
  const storage = persist ? localStorage : sessionStorage;
  const other = persist ? sessionStorage : localStorage;

  storage.setItem(TOKEN_STORAGE_KEY, accessToken);
  storage.setItem(USER_STORAGE_KEY, JSON.stringify(user));

  // Không để lại session cũ ở storage còn lại
  other.removeItem(TOKEN_STORAGE_KEY);
  other.removeItem(USER_STORAGE_KEY);
};

/** Xoá session khỏi cả hai storage */
export const clearSession = (): void => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(USER_STORAGE_KEY);
};

/** Đọc thông tin user đã lưu (null nếu chưa đăng nhập) */
export const getStoredUser = (): AuthUser | null => {
  try {
    const raw =
      localStorage.getItem(USER_STORAGE_KEY) ?? sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

/** Cập nhật thông tin user trong storage đang giữ session */
export const updateStoredUser = (user: AuthUser): void => {
  const targetStorage = localStorage.getItem(TOKEN_STORAGE_KEY)
    ? localStorage
    : sessionStorage.getItem(TOKEN_STORAGE_KEY)
      ? sessionStorage
      : localStorage;

  targetStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
};

/** Đã đăng nhập hay chưa (dựa trên access token) */
export const isAuthenticated = (): boolean => Boolean(getToken());
