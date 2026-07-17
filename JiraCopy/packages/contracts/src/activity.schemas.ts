import { z } from "zod";

export const listActivityQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ListActivityQuery = z.infer<typeof listActivityQuerySchema>;
