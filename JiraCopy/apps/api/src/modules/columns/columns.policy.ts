import type { ProjectRole } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";

export function canManageColumns(role: ProjectRole): boolean {
  return role === "PROJECT_ADMIN";
}

export const columnsPolicy = {
  assertCanManageColumns(role: ProjectRole): void {
    if (!canManageColumns(role)) {
      throw new AppError(
        403,
        ErrorCodes.PROJECT_ACCESS_DENIED,
        "Only project admins can manage board columns."
      );
    }
  },
};
