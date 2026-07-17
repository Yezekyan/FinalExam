import { apiClient } from "../../../lib/apiClient";
import type { ApiEnvelope, CommentDTO, PageMeta, PaginatedEnvelope } from "../../../types";
import type { CreateCommentRequest, UpdateCommentRequest } from "@flowboard/contracts";

export async function fetchComments(
  issueId: string,
  cursor: string | undefined
): Promise<{ items: CommentDTO[]; meta: PageMeta }> {
  const res = await apiClient.get<PaginatedEnvelope<CommentDTO>>(`/issues/${issueId}/comments`, {
    params: cursor ? { cursor } : undefined,
  });
  return { items: res.data.data, meta: res.data.meta };
}

export async function createComment(
  issueId: string,
  input: CreateCommentRequest
): Promise<CommentDTO> {
  const res = await apiClient.post<ApiEnvelope<CommentDTO>>(`/issues/${issueId}/comments`, input);
  return res.data.data;
}

export async function updateComment(
  commentId: string,
  input: UpdateCommentRequest
): Promise<CommentDTO> {
  const res = await apiClient.patch<ApiEnvelope<CommentDTO>>(`/comments/${commentId}`, input);
  return res.data.data;
}

export async function deleteComment(commentId: string): Promise<void> {
  await apiClient.delete(`/comments/${commentId}`);
}
