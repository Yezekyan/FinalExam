import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../lib/queryClient";
import { fetchBoard } from "../api/board.api";

export function useBoard(projectId: string) {
  return useQuery({
    queryKey: queryKeys.projects.board(projectId),
    queryFn: () => fetchBoard(projectId),
    enabled: projectId.length > 0,
  });
}
