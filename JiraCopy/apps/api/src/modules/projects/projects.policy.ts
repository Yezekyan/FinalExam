import type { ProjectRole, WorkspaceRole } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";

export function canCreateProject(workspaceRole: WorkspaceRole): boolean {
  return workspaceRole === "OWNER" || workspaceRole === "ADMIN";
}

export function canManageProject(role: ProjectRole): boolean {
  return role === "PROJECT_ADMIN";
}

export function canRemoveProjectMember(
  actor: { userId: string; role: ProjectRole },
  target: { userId: string }
): boolean {
  return actor.userId === target.userId || canManageProject(actor.role);
}

function deny(message: string): never {
  throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, message);
}

export const projectsPolicy = {
  assertCanCreateProject(workspaceRole: WorkspaceRole): void {
    if (!canCreateProject(workspaceRole)) {
      throw new AppError(
        403,
        ErrorCodes.WORKSPACE_ACCESS_DENIED,
        "Only workspace owners and admins can create projects."
      );
    }
  },
  assertCanManageProject(role: ProjectRole): void {
    if (!canManageProject(role)) deny("You do not have permission to manage this project.");
  },
  assertCanRemoveMember(
    actor: { userId: string; role: ProjectRole },
    target: { userId: string }
  ): void {
    if (!canRemoveProjectMember(actor, target)) {
      deny("You do not have permission to remove this member.");
    }
  },
};
