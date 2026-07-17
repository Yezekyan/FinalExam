import type { ProjectRole } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";

export function canComment(role: ProjectRole): boolean {
  return role === "PROJECT_ADMIN" || role === "PROJECT_MEMBER";
}

export function canEditComment(role: ProjectRole, authorId: string, userId: string): boolean {
  return canComment(role) && authorId === userId;
}

export function canDeleteComment(role: ProjectRole, authorId: string, userId: string): boolean {
  if (role === "PROJECT_ADMIN") {
    return true;
  }
  return role === "PROJECT_MEMBER" && authorId === userId;
}

function deny(message: string): never {
  throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, message);
}

export const commentsPolicy = {
  assertCanComment(role: ProjectRole): void {
    if (!canComment(role)) deny("You do not have permission to comment in this project.");
  },
  assertCanEditComment(role: ProjectRole, authorId: string, userId: string): void {
    if (!canEditComment(role, authorId, userId)) {
      deny("Only the author can edit this comment.");
    }
  },
  assertCanDeleteComment(role: ProjectRole, authorId: string, userId: string): void {
    if (!canDeleteComment(role, authorId, userId)) {
      deny("You do not have permission to delete this comment.");
    }
  },
};
