import type { WorkspaceRole } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";

export function canUpdateWorkspace(role: WorkspaceRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canDeleteWorkspace(role: WorkspaceRole): boolean {
  return role === "OWNER";
}

export function canManageMembers(role: WorkspaceRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canAssignRole(actorRole: WorkspaceRole, targetRole: WorkspaceRole): boolean {
  if (!canManageMembers(actorRole)) {
    return false;
  }
  if (targetRole === "OWNER") {
    return false;
  }
  return targetRole === "MEMBER" || actorRole === "OWNER";
}

export function canChangeMemberRole(
  actorRole: WorkspaceRole,
  currentTargetRole: WorkspaceRole,
  newTargetRole: WorkspaceRole
): boolean {
  if (currentTargetRole === "OWNER") {
    return false;
  }
  if (currentTargetRole === "ADMIN" && actorRole !== "OWNER") {
    return false;
  }
  return canAssignRole(actorRole, newTargetRole);
}

export function canRemoveMember(
  actor: { userId: string; role: WorkspaceRole },
  target: { userId: string; role: WorkspaceRole }
): boolean {
  if (target.role === "OWNER") {
    return false;
  }
  if (actor.userId === target.userId) {
    return true;
  }
  if (target.role === "ADMIN") {
    return actor.role === "OWNER";
  }
  return canManageMembers(actor.role);
}

function deny(message: string): never {
  throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, message);
}

export const workspacesPolicy = {
  assertCanUpdateWorkspace(role: WorkspaceRole): void {
    if (!canUpdateWorkspace(role)) deny("You do not have permission to update this workspace.");
  },
  assertCanDeleteWorkspace(role: WorkspaceRole): void {
    if (!canDeleteWorkspace(role)) deny("Only the workspace owner can delete a workspace.");
  },
  assertCanAddMember(actorRole: WorkspaceRole, newMemberRole: WorkspaceRole): void {
    if (!canAssignRole(actorRole, newMemberRole)) {
      deny("You do not have permission to add a member with this role.");
    }
  },
  assertCanChangeMemberRole(
    actorRole: WorkspaceRole,
    currentTargetRole: WorkspaceRole,
    newTargetRole: WorkspaceRole
  ): void {
    if (!canChangeMemberRole(actorRole, currentTargetRole, newTargetRole)) {
      deny("You do not have permission to change this member's role.");
    }
  },
  assertCanRemoveMember(
    actor: { userId: string; role: WorkspaceRole },
    target: { userId: string; role: WorkspaceRole }
  ): void {
    if (!canRemoveMember(actor, target)) {
      deny("You do not have permission to remove this member.");
    }
  },
};
