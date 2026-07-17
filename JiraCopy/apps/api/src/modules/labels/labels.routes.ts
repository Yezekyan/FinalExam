import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { labelsController } from "./labels.controller";
import {
  createLabelBodySchema,
  labelParamsSchema,
  projectScopeParamsSchema,
  updateLabelBodySchema,
} from "./labels.schemas";

export const projectLabelsRouter = Router({ mergeParams: true });

projectLabelsRouter.use(authenticate, apiRateLimiter);

projectLabelsRouter.get("/", validate({ params: projectScopeParamsSchema }), labelsController.list);
projectLabelsRouter.post(
  "/",
  validate({ params: projectScopeParamsSchema, body: createLabelBodySchema }),
  labelsController.create
);

export const labelsRouter = Router();

labelsRouter.use(authenticate, apiRateLimiter);

labelsRouter.patch(
  "/:labelId",
  validate({ params: labelParamsSchema, body: updateLabelBodySchema }),
  labelsController.update
);
labelsRouter.delete("/:labelId", validate({ params: labelParamsSchema }), labelsController.remove);
