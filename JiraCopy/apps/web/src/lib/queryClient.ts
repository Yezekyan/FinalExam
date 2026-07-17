import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        if (error instanceof AxiosError && error.response && error.response.status < 500) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});

export const queryKeys = {
  auth: { me: ["auth", "me"] as const },
  workspaces: {
    all: ["workspaces"] as const,
    detail: (id: string) => ["workspaces", id] as const,
    members: (id: string) => ["workspaces", id, "members"] as const,
  },
  projects: {
    all: (wsId: string) => ["workspaces", wsId, "projects"] as const,
    detail: (id: string) => ["projects", id] as const,
    board: (id: string) => ["projects", id, "board"] as const,
    members: (id: string) => ["projects", id, "members"] as const,
    labels: (id: string) => ["projects", id, "labels"] as const,
    issues: (id: string, filters?: Record<string, string>) =>
      filters ? (["projects", id, "issues", filters] as const) : (["projects", id, "issues"] as const),
  },
  issues: {
    detail: (id: string) => ["issues", id] as const,
    comments: (id: string) => ["issues", id, "comments"] as const,
    activity: (id: string) => ["issues", id, "activity"] as const,
  },
};
