import { z } from "zod";
import { createLabelRequestSchema, updateLabelRequestSchema } from "@flowboard/contracts";

export const createLabelBodySchema = createLabelRequestSchema;
export const updateLabelBodySchema = updateLabelRequestSchema;

export const projectScopeParamsSchema = z.object({
  projectId: z.string().uuid("projectId must be a UUID"),
});

export const labelParamsSchema = z.object({
  labelId: z.string().uuid("labelId must be a UUID"),
});
