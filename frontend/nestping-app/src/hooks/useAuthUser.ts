import { useCallback, useMemo, useState } from 'react';
import { clearSession, getStoredUser } from '@/services/session';
import type { AuthUser } from '@/types';

/**
 * Lấy user hiện tại từ storage (đã đăng nhập) và cung cấp hàm logout.
 */
export function useAuthUser() {
  // `revision` chỉ để ép đọc lại storage khi session vừa thay đổi (login/logout)
  const [revision, setRevision] = useState(0);
  const user = useMemo<AuthUser | null>(() => getStoredUser(), [revision]);

  const logout = useCallback(() => {
    clearSession();
    setRevision((current) => current + 1);
  }, []);

  return { user, logout };
}
