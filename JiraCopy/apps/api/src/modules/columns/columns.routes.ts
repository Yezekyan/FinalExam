import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { columnsController } from "./columns.controller";
import {
  columnParamsSchema,
  createColumnBodySchema,
  deleteColumnQuerySchema,
  projectScopeParamsSchema,
  reorderColumnsBodySchema,
  updateColumnBodySchema,
} from "./columns.schemas";

export const projectColumnsRouter = Router({ mergeParams: true });

projectColumnsRouter.use(authenticate, apiRateLimiter);

projectColumnsRouter.post(
  "/",
  validate({ params: projectScopeParamsSchema, body: createColumnBodySchema }),
  columnsController.create
);
projectColumnsRouter.post(
  "/reorder",
  validate({ params: projectScopeParamsSchema, body: reorderColumnsBodySchema }),
  columnsController.reorder
);
projectColumnsRouter.patch(
  "/:columnId",
  validate({ params: columnParamsSchema, body: updateColumnBodySchema }),
  columnsController.update
);
projectColumnsRouter.delete(
  "/:columnId",
  validate({ params: columnParamsSchema, query: deleteColumnQuerySchema }),
  columnsController.remove
);
