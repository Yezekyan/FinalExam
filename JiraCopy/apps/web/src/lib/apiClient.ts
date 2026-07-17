import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiErrorBody } from "../types";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
  }
}

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export const apiClient = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

async function requestRefresh(): Promise<string | null> {
  try {
    const res = await axios.post<{ data: { accessToken: string } }>(
      "/api/v1/auth/refresh",
      undefined,
      { withCredentials: true }
    );
    setAccessToken(res.data.data.accessToken);
    return res.data.data.accessToken;
  } catch {
    setAccessToken(null);
    return null;
  }
}

let refreshInFlight: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      if (typeof navigator !== "undefined" && navigator.locks) {
        return (await navigator.locks.request("flowboard-token-refresh", () =>
          requestRefresh()
        )) as string | null;
      }
      return requestRefresh();
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetriableConfig | undefined;
  const status = error.response?.status;

  if (status === 401 && config && !config._retried && !config.skipAuthRefresh) {
    config._retried = true;
    const token = await refreshAccessToken();
    if (token) {
      return apiClient(config);
    }
  }

  throw error;
});

export function getApiErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const body = err.response?.data as ApiErrorBody | undefined;
    if (body?.error?.message) {
      return body.error.message;
    }
    if (err.code === "ERR_NETWORK") {
      return "Cannot reach the server. Check your connection and try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

export function getApiErrorCode(err: unknown): string | null {
  if (err instanceof AxiosError) {
    const body = err.response?.data as ApiErrorBody | undefined;
    return body?.error?.code ?? null;
  }
  return null;
}
