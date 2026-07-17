import { apiClient } from "../../../lib/apiClient";
import type { ApiEnvelope, WorkspaceMemberDTO, WorkspaceWithRoleDTO } from "../../../types";
import type {
  AddWorkspaceMemberRequest,
  CreateWorkspaceRequest,
  UpdateWorkspaceMemberRequest,
  UpdateWorkspaceRequest,
} from "@flowboard/contracts";

export async function fetchWorkspaces(): Promise<WorkspaceWithRoleDTO[]> {
  const res = await apiClient.get<ApiEnvelope<WorkspaceWithRoleDTO[]>>("/workspaces");
  return res.data.data;
}

export async function fetchWorkspace(workspaceId: string): Promise<WorkspaceWithRoleDTO> {
  const res = await apiClient.get<ApiEnvelope<WorkspaceWithRoleDTO>>(`/workspaces/${workspaceId}`);
  return res.data.data;
}

export async function createWorkspace(input: CreateWorkspaceRequest): Promise<WorkspaceWithRoleDTO> {
  const res = await apiClient.post<ApiEnvelope<WorkspaceWithRoleDTO>>("/workspaces", input);
  return res.data.data;
}

export async function fetchWorkspaceMembers(workspaceId: string): Promise<WorkspaceMemberDTO[]> {
  const res = await apiClient.get<ApiEnvelope<WorkspaceMemberDTO[]>>(
    `/workspaces/${workspaceId}/members`
  );
  return res.data.data;
}

export async function addWorkspaceMember(
  workspaceId: string,
  input: AddWorkspaceMemberRequest
): Promise<WorkspaceMemberDTO> {
  const res = await apiClient.post<ApiEnvelope<WorkspaceMemberDTO>>(
    `/workspaces/${workspaceId}/members`,
    input
  );
  return res.data.data;
}

export async function updateWorkspace(
  workspaceId: string,
  input: UpdateWorkspaceRequest
): Promise<WorkspaceWithRoleDTO> {
  const res = await apiClient.patch<ApiEnvelope<WorkspaceWithRoleDTO>>(
    `/workspaces/${workspaceId}`,
    input
  );
  return res.data.data;
}

export async function deleteWorkspace(workspaceId: string): Promise<void> {
  await apiClient.delete(`/workspaces/${workspaceId}`);
}

export async function updateWorkspaceMember(
  workspaceId: string,
  userId: string,
  input: UpdateWorkspaceMemberRequest
): Promise<WorkspaceMemberDTO> {
  const res = await apiClient.patch<ApiEnvelope<WorkspaceMemberDTO>>(
    `/workspaces/${workspaceId}/members/${userId}`,
    input
  );
  return res.data.data;
}

export async function removeWorkspaceMember(workspaceId: string, userId: string): Promise<void> {
  await apiClient.delete(`/workspaces/${workspaceId}/members/${userId}`);
}
