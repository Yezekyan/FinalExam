import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toColumnDTO } from "./columns.mapper";
import { columnsService } from "./columns.service";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const columnsController = {
  create: asyncHandler(async (req, res) => {
    const column = await columnsService.createColumn(currentUserId(req), req.params.projectId, req.body);
    res.status(201).json({ data: toColumnDTO(column) });
  }),

  update: asyncHandler(async (req, res) => {
    const column = await columnsService.updateColumn(
      currentUserId(req),
      req.params.projectId,
      req.params.columnId,
      req.body
    );
    res.status(200).json({ data: toColumnDTO(column) });
  }),

  reorder: asyncHandler(async (req, res) => {
    const columns = await columnsService.reorderColumns(
      currentUserId(req),
      req.params.projectId,
      req.body
    );
    res.status(200).json({ data: columns.map(toColumnDTO) });
  }),

  remove: asyncHandler(async (req, res) => {
    const { moveIssuesTo } = req.query as { moveIssuesTo?: string };
    await columnsService.deleteColumn(
      currentUserId(req),
      req.params.projectId,
      req.params.columnId,
      moveIssuesTo
    );
    res.status(200).json({ data: { deleted: true } });
  }),
};
