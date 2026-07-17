import { z } from "zod";
import {
  addWorkspaceMemberRequestSchema,
  createWorkspaceRequestSchema,
  updateWorkspaceMemberRequestSchema,
  updateWorkspaceRequestSchema,
} from "@flowboard/contracts";

export const createWorkspaceBodySchema = createWorkspaceRequestSchema;
export const updateWorkspaceBodySchema = updateWorkspaceRequestSchema;
export const addMemberBodySchema = addWorkspaceMemberRequestSchema;
export const updateMemberBodySchema = updateWorkspaceMemberRequestSchema;

export const workspaceParamsSchema = z.object({
  workspaceId: z.string().uuid("workspaceId must be a UUID"),
});

export const workspaceMemberParamsSchema = workspaceParamsSchema.extend({
  userId: z.string().uuid("userId must be a UUID"),
});
