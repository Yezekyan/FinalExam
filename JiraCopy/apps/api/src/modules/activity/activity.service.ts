import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { paginate, type PageMeta } from "../../shared/utils/pagination";
import { activityRepository, type ActivityWithActor } from "./activity.repository";
import type { ListActivityQuery } from "@flowboard/contracts";

async function assertProjectAccess(userId: string, projectId: string): Promise<void> {
  const project = await activityRepository.findProjectById(projectId);
  if (!project) {
    throw new AppError(404, ErrorCodes.PROJECT_NOT_FOUND, "Project not found.");
  }
  const workspaceMembership = await activityRepository.findWorkspaceMembership(
    project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }
  const projectMembership = await activityRepository.findProjectMembership(projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }
}

async function listProjectActivity(
  userId: string,
  projectId: string,
  query: ListActivityQuery
): Promise<{ items: ActivityWithActor[]; meta: PageMeta }> {
  await assertProjectAccess(userId, projectId);
  const rows = await activityRepository.listProjectActivity(projectId, query.cursor, query.limit);
  return paginate(rows, query.limit);
}

export const activityService = {
  listProjectActivity,
};
