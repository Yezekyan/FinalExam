import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { commentsController } from "./comments.controller";
import {
  commentParamsSchema,
  commentsQuerySchema,
  createCommentBodySchema,
  issueScopeParamsSchema,
  updateCommentBodySchema,
} from "./comments.schemas";

export const issueCommentsRouter = Router({ mergeParams: true });

issueCommentsRouter.use(authenticate, apiRateLimiter);

issueCommentsRouter.get(
  "/",
  validate({ params: issueScopeParamsSchema, query: commentsQuerySchema }),
  commentsController.list
);
issueCommentsRouter.post(
  "/",
  validate({ params: issueScopeParamsSchema, body: createCommentBodySchema }),
  commentsController.create
);

export const commentsRouter = Router();

commentsRouter.use(authenticate, apiRateLimiter);

commentsRouter.patch(
  "/:commentId",
  validate({ params: commentParamsSchema, body: updateCommentBodySchema }),
  commentsController.update
);
commentsRouter.delete("/:commentId", validate({ params: commentParamsSchema }), commentsController.remove);
