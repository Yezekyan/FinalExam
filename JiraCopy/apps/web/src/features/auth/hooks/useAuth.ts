import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { setAccessToken } from "../../../lib/apiClient";
import { queryKeys } from "../../../lib/queryClient";
import type { UserDTO } from "../../../types";
import {
  fetchCurrentUser,
  login,
  logout,
  register,
  updateProfile,
  type AuthSession,
} from "../api/auth.api";

export function useCurrentUser() {
  return useQuery<UserDTO | null>({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      try {
        return await fetchCurrentUser();
      } catch (err) {
        if (err instanceof AxiosError && err.response?.status === 401) {
          return null;
        }
        throw err;
      }
    },
    staleTime: Infinity,
  });
}

function useSessionStart() {
  const queryClient = useQueryClient();
  return (session: AuthSession) => {
    setAccessToken(session.accessToken);
    queryClient.setQueryData(queryKeys.auth.me, session.user);
  };
}

export function useLogin() {
  const startSession = useSessionStart();
  return useMutation({
    mutationFn: login,
    onSuccess: startSession,
  });
}

export function useRegister() {
  const startSession = useSessionStart();
  return useMutation({
    mutationFn: register,
    onSuccess: startSession,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (user: UserDTO) => {
      queryClient.setQueryData(queryKeys.auth.me, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      setAccessToken(null);
      queryClient.setQueryData(queryKeys.auth.me, null);
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
      });
    },
  });
}
