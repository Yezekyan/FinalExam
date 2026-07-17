import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { activityController } from "./activity.controller";
import { activityQuerySchema, projectScopeParamsSchema } from "./activity.schemas";

export const projectActivityRouter = Router({ mergeParams: true });

projectActivityRouter.use(authenticate, apiRateLimiter);

projectActivityRouter.get(
  "/",
  validate({ params: projectScopeParamsSchema, query: activityQuerySchema }),
  activityController.listForProject
);
