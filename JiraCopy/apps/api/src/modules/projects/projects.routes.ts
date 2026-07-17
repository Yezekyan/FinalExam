import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { projectsController } from "./projects.controller";
import {
  addMemberBodySchema,
  createProjectBodySchema,
  projectMemberParamsSchema,
  projectParamsSchema,
  updateMemberBodySchema,
  updateProjectBodySchema,
  workspaceScopeParamsSchema,
} from "./projects.schemas";

export const workspaceProjectsRouter = Router({ mergeParams: true });

workspaceProjectsRouter.use(authenticate, apiRateLimiter);

workspaceProjectsRouter.get(
  "/",
  validate({ params: workspaceScopeParamsSchema }),
  projectsController.list
);
workspaceProjectsRouter.post(
  "/",
  validate({ params: workspaceScopeParamsSchema, body: createProjectBodySchema }),
  projectsController.create
);

export const projectsRouter = Router();

projectsRouter.use(authenticate, apiRateLimiter);

projectsRouter.get("/:projectId", validate({ params: projectParamsSchema }), projectsController.get);
projectsRouter.patch(
  "/:projectId",
  validate({ params: projectParamsSchema, body: updateProjectBodySchema }),
  projectsController.update
);
projectsRouter.delete(
  "/:projectId",
  validate({ params: projectParamsSchema }),
  projectsController.remove
);

projectsRouter.get(
  "/:projectId/board",
  validate({ params: projectParamsSchema }),
  projectsController.board
);

projectsRouter.get(
  "/:projectId/members",
  validate({ params: projectParamsSchema }),
  projectsController.listMembers
);
projectsRouter.post(
  "/:projectId/members",
  validate({ params: projectParamsSchema, body: addMemberBodySchema }),
  projectsController.addMember
);
projectsRouter.patch(
  "/:projectId/members/:userId",
  validate({ params: projectMemberParamsSchema, body: updateMemberBodySchema }),
  projectsController.updateMember
);
projectsRouter.delete(
  "/:projectId/members/:userId",
  validate({ params: projectMemberParamsSchema }),
  projectsController.removeMember
);
