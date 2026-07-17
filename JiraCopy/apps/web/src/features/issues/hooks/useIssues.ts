import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../lib/queryClient";
import type { CreateIssueRequest, MoveIssueRequest, UpdateIssueRequest } from "@flowboard/contracts";
import type { IssueDTO } from "../../../types";
import {
  createIssue,
  deleteIssue,
  fetchIssue,
  fetchIssueActivity,
  fetchProjectIssues,
  moveIssue,
  updateIssue,
  type IssuesListFilters,
} from "../api/issues.api";

export function useProjectIssues(projectId: string, filters: IssuesListFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.projects.issues(
      projectId,
      Object.fromEntries(Object.entries(filters).filter(([, v]) => Boolean(v)))
    ),
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      fetchProjectIssues(projectId, filters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasMore ? lastPage.meta.nextCursor ?? undefined : undefined,
    enabled: projectId.length > 0,
  });
}

export function useCreateIssue(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateIssueRequest) => createIssue(projectId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(projectId) });
    },
  });
}

export function useIssue(issueId: string) {
  return useQuery({
    queryKey: queryKeys.issues.detail(issueId),
    queryFn: () => fetchIssue(issueId),
    enabled: issueId.length > 0,
  });
}

export function useIssueActivity(issueId: string) {
  return useQuery({
    queryKey: queryKeys.issues.activity(issueId),
    queryFn: () => fetchIssueActivity(issueId),
    enabled: issueId.length > 0,
  });
}

export function useMoveIssue() {
  return useMutation({
    mutationFn: ({ issueId, body }: { issueId: string; body: MoveIssueRequest }) =>
      moveIssue(issueId, body),
  });
}

export function useUpdateIssue(issueId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateIssueRequest) => updateIssue(issueId, input),
    onSuccess: (updated: IssueDTO) => {
      queryClient.setQueryData(queryKeys.issues.detail(issueId), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.activity(issueId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(updated.projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(updated.projectId) });
    },
  });
}

export function useDeleteIssue(issueId: string, projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteIssue(issueId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.issues.detail(issueId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(projectId) });
    },
  });
}
