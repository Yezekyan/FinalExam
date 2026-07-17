import { z } from "zod";
import { issueTypeSchema, prioritySchema } from "@flowboard/contracts";

export {
  createIssueRequestSchema,
  issueTypeSchema,
  prioritySchema,
  type CreateIssueRequest,
  type IssueTypeValue,
  type PriorityValue,
} from "@flowboard/contracts";

export const issueEditFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(10000),
  type: issueTypeSchema,
  priority: prioritySchema,
  assigneeId: z.string(),
  dueDate: z.string(),
});
export type IssueEditFormValues = z.infer<typeof issueEditFormSchema>;
