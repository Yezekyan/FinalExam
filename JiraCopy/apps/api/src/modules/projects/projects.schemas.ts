import { z } from "zod";
import {
  addProjectMemberRequestSchema,
  createProjectRequestSchema,
  updateProjectMemberRequestSchema,
  updateProjectRequestSchema,
} from "@flowboard/contracts";

export const createProjectBodySchema = createProjectRequestSchema;
export const updateProjectBodySchema = updateProjectRequestSchema;
export const addMemberBodySchema = addProjectMemberRequestSchema;
export const updateMemberBodySchema = updateProjectMemberRequestSchema;

export const workspaceScopeParamsSchema = z.object({
  workspaceId: z.string().uuid("workspaceId must be a UUID"),
});

export const projectParamsSchema = z.object({
  projectId: z.string().uuid("projectId must be a UUID"),
});

export const projectMemberParamsSchema = projectParamsSchema.extend({
  userId: z.string().uuid("userId must be a UUID"),
});
