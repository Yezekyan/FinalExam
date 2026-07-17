import { z } from "zod";

const columnColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #ff5533");

export const createColumnRequestSchema = z.object({
  name: z.string().trim().min(1, "Column name is required").max(50),
  color: columnColorSchema.optional(),
  isDoneColumn: z.boolean().default(false),
});
export type CreateColumnRequest = z.infer<typeof createColumnRequestSchema>;

export const updateColumnRequestSchema = z
  .object({
    name: z.string().trim().min(1, "Column name is required").max(50).optional(),
    color: columnColorSchema.nullable().optional(),
    isDoneColumn: z.boolean().optional(),
  })
  .refine(
    (body) => body.name !== undefined || body.color !== undefined || body.isDoneColumn !== undefined,
    { message: "At least one field must be provided" }
  );
export type UpdateColumnRequest = z.infer<typeof updateColumnRequestSchema>;

export const reorderColumnsRequestSchema = z.object({
  columnIds: z.array(z.string().uuid()).min(1),
});
export type ReorderColumnsRequest = z.infer<typeof reorderColumnsRequestSchema>;
