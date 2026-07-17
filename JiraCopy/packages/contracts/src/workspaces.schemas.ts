import { z } from "zod";

export const assignableWorkspaceRoleSchema = z.enum(["ADMIN", "MEMBER"]);
export type AssignableWorkspaceRole = z.infer<typeof assignableWorkspaceRoleSchema>;

export const createWorkspaceRequestSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required").max(100),
});
export type CreateWorkspaceRequest = z.infer<typeof createWorkspaceRequestSchema>;

export const updateWorkspaceRequestSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required").max(100),
});
export type UpdateWorkspaceRequest = z.infer<typeof updateWorkspaceRequestSchema>;

export const addWorkspaceMemberRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Must be a valid email address").max(255),
  role: assignableWorkspaceRoleSchema.default("MEMBER"),
});
export type AddWorkspaceMemberRequest = z.infer<typeof addWorkspaceMemberRequestSchema>;

export const updateWorkspaceMemberRequestSchema = z.object({
  role: assignableWorkspaceRoleSchema,
});
export type UpdateWorkspaceMemberRequest = z.infer<typeof updateWorkspaceMemberRequestSchema>;
