export interface UserDTO {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
}

export interface RequestMeta {
  userAgent: string | null;
  ipHash: string | null;
}

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}
