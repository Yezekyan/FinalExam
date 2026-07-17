import { apiClient } from "../../../lib/apiClient";
import type {
  ApiEnvelope,
  ColumnDTO,
  LabelDTO,
  ProjectListItemDTO,
  ProjectMemberDTO,
  ProjectWithRoleDTO,
} from "../../../types";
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

export async function fetchProjects(workspaceId: string): Promise<ProjectListItemDTO[]> {
  const res = await apiClient.get<ApiEnvelope<ProjectListItemDTO[]>>(
    `/workspaces/${workspaceId}/projects`
  );
  return res.data.data;
}

export async function createProject(
  workspaceId: string,
  input: CreateProjectRequest
): Promise<ProjectWithRoleDTO> {
  const res = await apiClient.post<ApiEnvelope<ProjectWithRoleDTO>>(
    `/workspaces/${workspaceId}/projects`,
    input
  );
  return res.data.data;
}

export async function fetchProjectMembers(projectId: string): Promise<ProjectMemberDTO[]> {
  const res = await apiClient.get<ApiEnvelope<ProjectMemberDTO[]>>(`/projects/${projectId}/members`);
  return res.data.data;
}

export async function fetchProjectLabels(projectId: string): Promise<LabelDTO[]> {
  const res = await apiClient.get<ApiEnvelope<LabelDTO[]>>(`/projects/${projectId}/labels`);
  return res.data.data;
}

export async function updateProject(
  projectId: string,
  input: UpdateProjectRequest
): Promise<ProjectWithRoleDTO> {
  const res = await apiClient.patch<ApiEnvelope<ProjectWithRoleDTO>>(`/projects/${projectId}`, input);
  return res.data.data;
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiClient.delete(`/projects/${projectId}`);
}

export async function addProjectMember(
  projectId: string,
  input: AddProjectMemberRequest
): Promise<ProjectMemberDTO> {
  const res = await apiClient.post<ApiEnvelope<ProjectMemberDTO>>(
    `/projects/${projectId}/members`,
    input
  );
  return res.data.data;
}

export async function updateProjectMember(
  projectId: string,
  userId: string,
  input: UpdateProjectMemberRequest
): Promise<ProjectMemberDTO> {
  const res = await apiClient.patch<ApiEnvelope<ProjectMemberDTO>>(
    `/projects/${projectId}/members/${userId}`,
    input
  );
  return res.data.data;
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  await apiClient.delete(`/projects/${projectId}/members/${userId}`);
}

export async function createColumn(projectId: string, input: CreateColumnRequest): Promise<ColumnDTO> {
  const res = await apiClient.post<ApiEnvelope<ColumnDTO>>(`/projects/${projectId}/columns`, input);
  return res.data.data;
}

export async function updateColumn(
  projectId: string,
  columnId: string,
  input: UpdateColumnRequest
): Promise<ColumnDTO> {
  const res = await apiClient.patch<ApiEnvelope<ColumnDTO>>(
    `/projects/${projectId}/columns/${columnId}`,
    input
  );
  return res.data.data;
}

export async function deleteColumn(
  projectId: string,
  columnId: string,
  moveIssuesTo?: string
): Promise<void> {
  await apiClient.delete(`/projects/${projectId}/columns/${columnId}`, {
    params: moveIssuesTo ? { moveIssuesTo } : undefined,
  });
}

export async function reorderColumns(projectId: string, columnIds: string[]): Promise<ColumnDTO[]> {
  const res = await apiClient.post<ApiEnvelope<ColumnDTO[]>>(`/projects/${projectId}/columns/reorder`, {
    columnIds,
  });
  return res.data.data;
}

export async function createLabel(projectId: string, input: CreateLabelRequest): Promise<LabelDTO> {
  const res = await apiClient.post<ApiEnvelope<LabelDTO>>(`/projects/${projectId}/labels`, input);
  return res.data.data;
}

export async function updateLabel(labelId: string, input: UpdateLabelRequest): Promise<LabelDTO> {
  const res = await apiClient.patch<ApiEnvelope<LabelDTO>>(`/labels/${labelId}`, input);
  return res.data.data;
}

export async function deleteLabel(labelId: string): Promise<void> {
  await apiClient.delete(`/labels/${labelId}`);
}
