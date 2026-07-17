import { apiClient } from "../../../lib/apiClient";
import type {
  ActivityDTO,
  ApiEnvelope,
  IssueDTO,
  IssueType,
  PaginatedEnvelope,
  Priority,
} from "../../../types";
import type { CreateIssueRequest, MoveIssueRequest, UpdateIssueRequest } from "@flowboard/contracts";

export interface IssuesListFilters {
  search?: string;
  type?: IssueType;
  priority?: Priority;
  assigneeId?: string;
  labelId?: string;
  columnId?: string;
  sort?: "createdAt" | "updatedAt" | "priority";
  order?: "asc" | "desc";
}

export async function fetchProjectIssues(
  projectId: string,
  filters: IssuesListFilters,
  cursor?: string
): Promise<PaginatedEnvelope<IssueDTO>> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.set(key, value);
    }
  }
  if (cursor) {
    params.set("cursor", cursor);
  }
  const qs = params.toString();
  const res = await apiClient.get<PaginatedEnvelope<IssueDTO>>(
    `/projects/${projectId}/issues${qs ? `?${qs}` : ""}`
  );
  return res.data;
}

export async function createIssue(projectId: string, input: CreateIssueRequest): Promise<IssueDTO> {
  const res = await apiClient.post<ApiEnvelope<IssueDTO>>(`/projects/${projectId}/issues`, input);
  return res.data.data;
}

export async function fetchIssue(issueId: string): Promise<IssueDTO> {
  const res = await apiClient.get<ApiEnvelope<IssueDTO>>(`/issues/${issueId}`);
  return res.data.data;
}

export async function updateIssue(issueId: string, input: UpdateIssueRequest): Promise<IssueDTO> {
  const res = await apiClient.patch<ApiEnvelope<IssueDTO>>(`/issues/${issueId}`, input);
  return res.data.data;
}

export async function deleteIssue(issueId: string): Promise<void> {
  await apiClient.delete(`/issues/${issueId}`);
}

export async function fetchIssueActivity(issueId: string): Promise<ActivityDTO[]> {
  const res = await apiClient.get<ApiEnvelope<ActivityDTO[]>>(`/issues/${issueId}/activity`);
  return res.data.data;
}

export async function moveIssue(issueId: string, input: MoveIssueRequest): Promise<IssueDTO> {
  const res = await apiClient.post<ApiEnvelope<IssueDTO>>(`/issues/${issueId}/move`, input);
  return res.data.data;
}
