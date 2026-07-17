import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../lib/queryClient";
import type {
  AddProjectMemberRequest,
  CreateColumnRequest,
  CreateLabelRequest,
  CreateProjectRequest,
  UpdateColumnRequest,
  UpdateLabelRequest,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
} from "@flowboard/contracts";
import {
  addProjectMember,
  createColumn,
  createLabel,
  createProject,
  deleteColumn,
  deleteLabel,
  deleteProject,
  fetchProjectLabels,
  fetchProjectMembers,
  fetchProjects,
  removeProjectMember,
  reorderColumns,
  updateColumn,
  updateLabel,
  updateProject,
  updateProjectMember,
} from "../api/projects.api";

export function useProjects(workspaceId: string) {
  return useQuery({
    queryKey: queryKeys.projects.all(workspaceId),
    queryFn: () => fetchProjects(workspaceId),
    enabled: workspaceId.length > 0,
  });
}

export function useCreateProject(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectRequest) => createProject(workspaceId, input),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(workspaceId) });
      queryClient.setQueryData(queryKeys.projects.detail(project.id), project);
    },
  });
}

export function useProjectMembers(projectId: string) {
  return useQuery({
    queryKey: queryKeys.projects.members(projectId),
    queryFn: () => fetchProjectMembers(projectId),
    enabled: projectId.length > 0,
  });
}

export function useProjectLabels(projectId: string) {
  return useQuery({
    queryKey: queryKeys.projects.labels(projectId),
    queryFn: () => fetchProjectLabels(projectId),
    enabled: projectId.length > 0,
  });
}

export function useUpdateProject(projectId: string, workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProjectRequest) => updateProject(projectId, input),
    onSuccess: (project) => {
      queryClient.setQueryData(queryKeys.projects.detail(projectId), project);
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(workspaceId) });
    },
  });
}

export function useDeleteProject(projectId: string, workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.projects.detail(projectId) });
      queryClient.removeQueries({ queryKey: queryKeys.projects.board(projectId) });
      queryClient.removeQueries({ queryKey: queryKeys.projects.issues(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all(workspaceId) });
    },
  });
}

export function useAddProjectMember(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AddProjectMemberRequest) => addProjectMember(projectId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.members(projectId) });
    },
  });
}

export function useUpdateProjectMember(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, input }: { userId: string; input: UpdateProjectMemberRequest }) =>
      updateProjectMember(projectId, userId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.members(projectId) });
    },
  });
}

export function useRemoveProjectMember(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeProjectMember(projectId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.members(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
    },
  });
}

function useInvalidateColumns(projectId: string) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(projectId) });
  };
}

export function useCreateColumn(projectId: string) {
  const invalidate = useInvalidateColumns(projectId);
  return useMutation({
    mutationFn: (input: CreateColumnRequest) => createColumn(projectId, input),
    onSuccess: invalidate,
  });
}

export function useUpdateColumn(projectId: string) {
  const invalidate = useInvalidateColumns(projectId);
  return useMutation({
    mutationFn: ({ columnId, input }: { columnId: string; input: UpdateColumnRequest }) =>
      updateColumn(projectId, columnId, input),
    onSuccess: invalidate,
  });
}

export function useDeleteColumn(projectId: string) {
  const invalidate = useInvalidateColumns(projectId);
  return useMutation({
    mutationFn: ({ columnId, moveIssuesTo }: { columnId: string; moveIssuesTo?: string }) =>
      deleteColumn(projectId, columnId, moveIssuesTo),
    onSuccess: invalidate,
  });
}

export function useReorderColumns(projectId: string) {
  const invalidate = useInvalidateColumns(projectId);
  return useMutation({
    mutationFn: (columnIds: string[]) => reorderColumns(projectId, columnIds),
    onSuccess: invalidate,
  });
}

export function useCreateLabel(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLabelRequest) => createLabel(projectId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.labels(projectId) });
    },
  });
}

export function useUpdateLabel(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ labelId, input }: { labelId: string; input: UpdateLabelRequest }) =>
      updateLabel(labelId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.labels(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(projectId) });
    },
  });
}

export function useDeleteLabel(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (labelId: string) => deleteLabel(labelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.labels(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(projectId) });
    },
  });
}
