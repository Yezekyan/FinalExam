import { z } from "zod";

export const createCommentRequestSchema = z.object({
  body: z.string().trim().min(1, "Comment body is required").max(5000),
});
export type CreateCommentRequest = z.infer<typeof createCommentRequestSchema>;

export const updateCommentRequestSchema = z.object({
  body: z.string().trim().min(1, "Comment body is required").max(5000),
});
export type UpdateCommentRequest = z.infer<typeof updateCommentRequestSchema>;

export const listCommentsQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ListCommentsQuery = z.infer<typeof listCommentsQuerySchema>;
