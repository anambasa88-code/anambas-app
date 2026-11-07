import { z } from "zod";

export const detailNasabahParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type DetailNasabahParams = z.infer<typeof detailNasabahParamsSchema>;