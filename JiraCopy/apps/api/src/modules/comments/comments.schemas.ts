import { z } from "zod";
import {
  createCommentRequestSchema,
  listCommentsQuerySchema,
  updateCommentRequestSchema,
} from "@flowboard/contracts";

export const createCommentBodySchema = createCommentRequestSchema;
export const updateCommentBodySchema = updateCommentRequestSchema;
export const commentsQuerySchema = listCommentsQuerySchema;

export const issueScopeParamsSchema = z.object({
  issueId: z.string().uuid("issueId must be a UUID"),
});

export const commentParamsSchema = z.object({
  commentId: z.string().uuid("commentId must be a UUID"),
});
