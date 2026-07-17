import { z } from "zod";

export const projectRoleSchema = z.enum(["PROJECT_ADMIN", "PROJECT_MEMBER", "PROJECT_VIEWER"]);
export type ProjectRoleValue = z.infer<typeof projectRoleSchema>;

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,9}$/, "Key must be 2-10 characters: letters/digits, starting with a letter");

export const createProjectRequestSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(100),
  key: projectKeySchema.optional(),
  description: z.string().trim().max(2000).optional(),
});
export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>;

export const updateProjectRequestSchema = z
  .object({
    name: z.string().trim().min(1, "Project name is required").max(100).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((body) => body.name !== undefined || body.description !== undefined, {
    message: "At least one field must be provided",
  });
export type UpdateProjectRequest = z.infer<typeof updateProjectRequestSchema>;

export const addProjectMemberRequestSchema = z.object({
  userId: z.string().uuid("userId must be a UUID"),
  role: projectRoleSchema.default("PROJECT_MEMBER"),
});
export type AddProjectMemberRequest = z.infer<typeof addProjectMemberRequestSchema>;

export const updateProjectMemberRequestSchema = z.object({
  role: projectRoleSchema,
});
export type UpdateProjectMemberRequest = z.infer<typeof updateProjectMemberRequestSchema>;
