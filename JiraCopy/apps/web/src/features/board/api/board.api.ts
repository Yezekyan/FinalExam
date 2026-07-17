import { apiClient } from "../../../lib/apiClient";
import type { ApiEnvelope, BoardDTO } from "../../../types";

export async function fetchBoard(projectId: string): Promise<BoardDTO> {
  const res = await apiClient.get<ApiEnvelope<BoardDTO>>(`/projects/${projectId}/board`);
  return res.data.data;
}
