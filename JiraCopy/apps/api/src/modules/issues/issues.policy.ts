import type { ProjectRole } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";

export function canEditIssue(role: ProjectRole): boolean {
  return role === "PROJECT_ADMIN" || role === "PROJECT_MEMBER";
}

export function canDeleteIssue(role: ProjectRole, reporterId: string, userId: string): boolean {
  if (role === "PROJECT_ADMIN") {
    return true;
  }
  return role === "PROJECT_MEMBER" && reporterId === userId;
}

function deny(message: string): never {
  throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, message);
}

export const issuesPolicy = {
  assertCanEditIssue(role: ProjectRole): void {
    if (!canEditIssue(role)) deny("You do not have permission to modify issues in this project.");
  },
  assertCanDeleteIssue(role: ProjectRole, reporterId: string, userId: string): void {
    if (!canDeleteIssue(role, reporterId, userId)) {
      deny("You do not have permission to delete this issue.");
    }
  },
};
