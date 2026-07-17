import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { apiRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { workspacesController } from "./workspaces.controller";
import {
  addMemberBodySchema,
  createWorkspaceBodySchema,
  updateMemberBodySchema,
  updateWorkspaceBodySchema,
  workspaceMemberParamsSchema,
  workspaceParamsSchema,
} from "./workspaces.schemas";

const router = Router();

router.use(authenticate, apiRateLimiter);

router.get("/", workspacesController.list);
router.post("/", validate({ body: createWorkspaceBodySchema }), workspacesController.create);

router.get("/:workspaceId", validate({ params: workspaceParamsSchema }), workspacesController.get);
router.patch(
  "/:workspaceId",
  validate({ params: workspaceParamsSchema, body: updateWorkspaceBodySchema }),
  workspacesController.update
);
router.delete("/:workspaceId", validate({ params: workspaceParamsSchema }), workspacesController.remove);

router.get(
  "/:workspaceId/members",
  validate({ params: workspaceParamsSchema }),
  workspacesController.listMembers
);
router.post(
  "/:workspaceId/members",
  validate({ params: workspaceParamsSchema, body: addMemberBodySchema }),
  workspacesController.addMember
);
router.patch(
  "/:workspaceId/members/:userId",
  validate({ params: workspaceMemberParamsSchema, body: updateMemberBodySchema }),
  workspacesController.updateMember
);
router.delete(
  "/:workspaceId/members/:userId",
  validate({ params: workspaceMemberParamsSchema }),
  workspacesController.removeMember
);

export default router;
