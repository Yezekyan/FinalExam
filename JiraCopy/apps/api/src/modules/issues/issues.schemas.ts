import { z } from "zod";
import {
  createIssueRequestSchema,
  listColumnIssuesQuerySchema,
  listProjectIssuesQuerySchema,
  moveIssueRequestSchema,
  updateIssueRequestSchema,
} from "@flowboard/contracts";

export const createIssueBodySchema = createIssueRequestSchema;
export const updateIssueBodySchema = updateIssueRequestSchema;
export const moveIssueBodySchema = moveIssueRequestSchema;
export const columnIssuesQuerySchema = listColumnIssuesQuerySchema;
export const projectIssuesQuerySchema = listProjectIssuesQuerySchema;

export const projectScopeParamsSchema = z.object({
  projectId: z.string().uuid("projectId must be a UUID"),
});

export const columnIssuesParamsSchema = projectScopeParamsSchema.extend({
  columnId: z.string().uuid("columnId must be a UUID"),
});

export const issueParamsSchema = z.object({
  issueId: z.string().uuid("issueId must be a UUID"),
});
