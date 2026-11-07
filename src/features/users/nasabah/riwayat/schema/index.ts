import { z } from "zod";

export const riwayatQuerySchema = z.object({
  type: z.enum(["SEMUA", "SETOR", "TARIK"]).default("SEMUA"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type RiwayatQueryInput = z.infer<typeof riwayatQuerySchema>;