import type { ProjectRole } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";

export function canManageLabels(role: ProjectRole): boolean {
  return role === "PROJECT_ADMIN" || role === "PROJECT_MEMBER";
}

export const labelsPolicy = {
  assertCanManageLabels(role: ProjectRole): void {
    if (!canManageLabels(role)) {
      throw new AppError(
        403,
        ErrorCodes.PROJECT_ACCESS_DENIED,
        "You do not have permission to manage labels in this project."
      );
    }
  },
};
