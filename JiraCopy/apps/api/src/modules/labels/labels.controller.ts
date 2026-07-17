import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toLabelDTO } from "./labels.mapper";
import { labelsService } from "./labels.service";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const labelsController = {
  list: asyncHandler(async (req, res) => {
    const labels = await labelsService.listLabels(currentUserId(req), req.params.projectId);
    res.status(200).json({ data: labels.map(toLabelDTO) });
  }),

  create: asyncHandler(async (req, res) => {
    const label = await labelsService.createLabel(currentUserId(req), req.params.projectId, req.body);
    res.status(201).json({ data: toLabelDTO(label) });
  }),

  update: asyncHandler(async (req, res) => {
    const label = await labelsService.updateLabel(currentUserId(req), req.params.labelId, req.body);
    res.status(200).json({ data: toLabelDTO(label) });
  }),

  remove: asyncHandler(async (req, res) => {
    await labelsService.deleteLabel(currentUserId(req), req.params.labelId);
    res.status(200).json({ data: { deleted: true } });
  }),
};
