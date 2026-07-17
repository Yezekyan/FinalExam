import { z } from "zod";

export const issueTypeSchema = z.enum(["TASK", "BUG", "STORY", "EPIC"]);
export type IssueTypeValue = z.infer<typeof issueTypeSchema>;

export const prioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
export type PriorityValue = z.infer<typeof prioritySchema>;

export const createIssueRequestSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(10000).optional(),
  type: issueTypeSchema.default("TASK"),
  priority: prioritySchema.default("MEDIUM"),
  columnId: z.string().uuid().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
  labelIds: z.array(z.string().uuid()).max(20).optional(),
});
export type CreateIssueRequest = z.infer<typeof createIssueRequestSchema>;

export const updateIssueRequestSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    title: z.string().trim().min(1, "Title is required").max(200).optional(),
    description: z.string().trim().max(10000).nullable().optional(),
    type: issueTypeSchema.optional(),
    priority: prioritySchema.optional(),
    assigneeId: z.string().uuid().nullable().optional(),
    dueDate: z.coerce.date().nullable().optional(),
    labelIds: z.array(z.string().uuid()).max(20).optional(),
  })
  .refine(
    (body) => Object.keys(body).some((key) => key !== "expectedVersion"),
    { message: "At least one field to update must be provided" }
  );
export type UpdateIssueRequest = z.infer<typeof updateIssueRequestSchema>;

export const moveIssueRequestSchema = z.object({
  targetColumnId: z.string().uuid(),
  beforeIssueId: z.string().uuid().optional(),
  afterIssueId: z.string().uuid().optional(),
});
export type MoveIssueRequest = z.infer<typeof moveIssueRequestSchema>;

export const listColumnIssuesQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ListColumnIssuesQuery = z.infer<typeof listColumnIssuesQuerySchema>;

export const issueSortSchema = z.enum(["createdAt", "updatedAt", "priority"]);
export type IssueSortValue = z.infer<typeof issueSortSchema>;

export const listProjectIssuesQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().min(1).max(200).optional(),
  type: issueTypeSchema.optional(),
  priority: prioritySchema.optional(),
  assigneeId: z.union([z.string().uuid(), z.literal("none")]).optional(),
  labelId: z.string().uuid().optional(),
  columnId: z.string().uuid().optional(),
  sort: issueSortSchema.default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});
export type ListProjectIssuesQuery = z.infer<typeof listProjectIssuesQuerySchema>;
