import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toProjectActivityDTO } from "./activity.mapper";
import { activityService } from "./activity.service";
import type { ListActivityQuery } from "@flowboard/contracts";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const activityController = {
  listForProject: asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListActivityQuery;
    const { items, meta } = await activityService.listProjectActivity(
      currentUserId(req),
      req.params.projectId,
      query
    );
    res.status(200).json({ data: items.map(toProjectActivityDTO), meta });
  }),
};
