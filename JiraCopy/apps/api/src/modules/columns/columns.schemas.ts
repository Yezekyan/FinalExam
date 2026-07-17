import { z } from "zod";
import {
  createColumnRequestSchema,
  reorderColumnsRequestSchema,
  updateColumnRequestSchema,
} from "@flowboard/contracts";

export const createColumnBodySchema = createColumnRequestSchema;
export const updateColumnBodySchema = updateColumnRequestSchema;
export const reorderColumnsBodySchema = reorderColumnsRequestSchema;

export const projectScopeParamsSchema = z.object({
  projectId: z.string().uuid("projectId must be a UUID"),
});

export const columnParamsSchema = projectScopeParamsSchema.extend({
  columnId: z.string().uuid("columnId must be a UUID"),
});

export const deleteColumnQuerySchema = z.object({
  moveIssuesTo: z.string().uuid("moveIssuesTo must be a UUID").optional(),
});
