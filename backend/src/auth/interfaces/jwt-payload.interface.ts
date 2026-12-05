export interface JwtPayload {
  /** User id trong bảng `nestping.users` */
  userId: string;
  /** Role của user (hiện tại chưa có cột role trong DB nên dùng role mặc định) */
  role: string;
  name: string;
  email: string;
  /** Standard JWT subject — trùng với userId */
  sub: string;
  iat?: number;
  exp?: number;
}

/**
 * User do JwtStrategy xác thực và gắn vào request (`request.user`).
 * Chỉ chứa các field an toàn, không bao gồm password.
 */
export interface AuthenticatedUser {
  userId: string;
  role: string;
  name: string;
  email: string;
}
