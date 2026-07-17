import { z } from "zod";
import { listActivityQuerySchema } from "@flowboard/contracts";

export const activityQuerySchema = listActivityQuerySchema;

export const projectScopeParamsSchema = z.object({
  projectId: z.string().uuid("projectId must be a UUID"),
});
