import type { Request } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toCommentDTO } from "./comments.mapper";
import { commentsService } from "./comments.service";
import type { ListCommentsQuery } from "@flowboard/contracts";

function currentUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
  }
  return req.user.id;
}

export const commentsController = {
  list: asyncHandler(async (req, res) => {
    const query = req.query as unknown as ListCommentsQuery;
    const { items, meta } = await commentsService.listComments(
      currentUserId(req),
      req.params.issueId,
      query
    );
    res.status(200).json({ data: items.map(toCommentDTO), meta });
  }),

  create: asyncHandler(async (req, res) => {
    const comment = await commentsService.createComment(currentUserId(req), req.params.issueId, req.body);
    res.status(201).json({ data: toCommentDTO(comment) });
  }),

  update: asyncHandler(async (req, res) => {
    const comment = await commentsService.updateComment(currentUserId(req), req.params.commentId, req.body);
    res.status(200).json({ data: toCommentDTO(comment) });
  }),

  remove: asyncHandler(async (req, res) => {
    await commentsService.deleteComment(currentUserId(req), req.params.commentId);
    res.status(200).json({ data: { deleted: true } });
  }),
};
