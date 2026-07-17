import { z } from "zod";

export const registerRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Must be a valid email address").max(255),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(32, "Username must be at most 32 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username may only contain letters, numbers, hyphens, and underscores"),
  displayName: z.string().trim().min(1, "Display name is required").max(100),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});
export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Must be a valid email address"),
  password: z.string().min(1, "Password is required"),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const updateProfileRequestSchema = z
  .object({
    displayName: z.string().trim().min(1, "Display name is required").max(100).optional(),
    avatarUrl: z.string().trim().url("Must be a valid URL").max(500).nullable().optional(),
  })
  .refine((body) => body.displayName !== undefined || body.avatarUrl !== undefined, {
    message: "At least one field must be provided",
  });
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
