import { z } from "zod";

export const setHargaLokalSchema = z.object({
  barangId: z.coerce.number().int().positive(),
  hargaLokal: z.coerce.number().positive(),
});

export type SetHargaLokalInput = z.infer<typeof setHargaLokalSchema>;