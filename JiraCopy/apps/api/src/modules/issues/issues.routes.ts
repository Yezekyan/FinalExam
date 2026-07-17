import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { issuesController } from "./issues.controller";
import {
  columnIssuesParamsSchema,
  columnIssuesQuerySchema,
  createIssueBodySchema,
  issueParamsSchema,
  moveIssueBodySchema,
  projectIssuesQuerySchema,
  projectScopeParamsSchema,
  updateIssueBodySchema,
} from "./issues.schemas";

export const projectIssuesRouter = Router({ mergeParams: true });

projectIssuesRouter.use(authenticate, apiRateLimiter);

projectIssuesRouter.post(
  "/",
  validate({ params: projectScopeParamsSchema, body: createIssueBodySchema }),
  issuesController.create
);

projectIssuesRouter.get(
  "/",
  validate({ params: projectScopeParamsSchema, query: projectIssuesQuerySchema }),
  issuesController.listProjectIssues
);

export const columnIssuesRouter = Router({ mergeParams: true });

columnIssuesRouter.use(authenticate, apiRateLimiter);

columnIssuesRouter.get(
  "/",
  validate({ params: columnIssuesParamsSchema, query: columnIssuesQuerySchema }),
  issuesController.listColumnIssues
);

export const issuesRouter = Router();

issuesRouter.use(authenticate, apiRateLimiter);

issuesRouter.get("/:issueId", validate({ params: issueParamsSchema }), issuesController.get);
issuesRouter.patch(
  "/:issueId",
  validate({ params: issueParamsSchema, body: updateIssueBodySchema }),
  issuesController.update
);
issuesRouter.post(
  "/:issueId/move",
  validate({ params: issueParamsSchema, body: moveIssueBodySchema }),
  issuesController.move
);
issuesRouter.delete("/:issueId", validate({ params: issueParamsSchema }), issuesController.remove);
issuesRouter.get("/:issueId/activity", validate({ params: issueParamsSchema }), issuesController.activity);
