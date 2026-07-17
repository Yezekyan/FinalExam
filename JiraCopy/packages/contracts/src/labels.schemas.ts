import { z } from "zod";

export const labelColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #ff5533");

export const createLabelRequestSchema = z.object({
  name: z.string().trim().min(1, "Label name is required").max(50),
  color: labelColorSchema,
});
export type CreateLabelRequest = z.infer<typeof createLabelRequestSchema>;

export const updateLabelRequestSchema = z
  .object({
    name: z.string().trim().min(1, "Label name is required").max(50).optional(),
    color: labelColorSchema.optional(),
  })
  .refine((body) => body.name !== undefined || body.color !== undefined, {
    message: "At least one field must be provided",
  });
export type UpdateLabelRequest = z.infer<typeof updateLabelRequestSchema>;
