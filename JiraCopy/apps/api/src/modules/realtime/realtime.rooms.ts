import { ErrorCodes } from "../../shared/errors/errorCodes";
import { realtimeRepository } from "./realtime.repository";

export function workspaceRoom(workspaceId: string): string {
  return `workspace:${workspaceId}`;
}

export function projectRoom(projectId: string): string {
  return `project:${projectId}`;
}

export function issueRoom(issueId: string): string {
  return `issue:${issueId}`;
}

export async function checkProjectRoomAccess(userId: string, projectId: string): Promise<string | null> {
  const project = await realtimeRepository.findProjectById(projectId);
  if (!project) {
    return ErrorCodes.PROJECT_NOT_FOUND;
  }
  const workspaceMembership = await realtimeRepository.findWorkspaceMembership(
    project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    return ErrorCodes.WORKSPACE_ACCESS_DENIED;
  }
  const projectMembership = await realtimeRepository.findProjectMembership(projectId, userId);
  if (!projectMembership) {
    return ErrorCodes.PROJECT_ACCESS_DENIED;
  }
  return null;
}
