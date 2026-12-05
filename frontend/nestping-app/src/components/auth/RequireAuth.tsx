import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { isAuthenticated } from '@/services/session';

interface RequireAuthProps {
  children: ReactNode;
}

/**
 * Chặn các route cần đăng nhập.
 * Nếu chưa có access token thì chuyển hướng về /login.
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
