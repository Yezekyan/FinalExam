import { apiClient } from "../../../lib/apiClient";
import type { ApiEnvelope, UserDTO } from "../../../types";
import type { LoginRequest, RegisterRequest, UpdateProfileRequest } from "@flowboard/contracts";

export interface AuthSession {
  user: UserDTO;
  accessToken: string;
}

export async function register(input: RegisterRequest): Promise<AuthSession> {
  const res = await apiClient.post<ApiEnvelope<AuthSession>>("/auth/register", input, {
    skipAuthRefresh: true,
  });
  return res.data.data;
}

export async function login(input: LoginRequest): Promise<AuthSession> {
  const res = await apiClient.post<ApiEnvelope<AuthSession>>("/auth/login", input, {
    skipAuthRefresh: true,
  });
  return res.data.data;
}

export async function logout(): Promise<void> {
  await apiClient.post("/auth/logout");
}

export async function fetchCurrentUser(): Promise<UserDTO> {
  const res = await apiClient.get<ApiEnvelope<{ user: UserDTO }>>("/auth/me");
  return res.data.data.user;
}

export async function updateProfile(input: UpdateProfileRequest): Promise<UserDTO> {
  const res = await apiClient.patch<ApiEnvelope<{ user: UserDTO }>>("/auth/me", input);
  return res.data.data.user;
}
