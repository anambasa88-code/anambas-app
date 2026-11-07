import { z } from "zod";

export const createPenarikanSchema = z.object({
  nasabah_id: z.coerce.number().int().positive(),
  jumlah_tarik: z.coerce.number().positive(),
  catatan_tarik: z.string().optional().default(""),
});

export const cancelPenarikanSchema = z.object({
  id_tarik: z.string().min(1),
  alasan_batal: z.string().trim().min(1, "Alasan pembatalan wajib diisi"),
});

export type CreatePenarikanInput = z.infer<typeof createPenarikanSchema>;
export type CancelPenarikanInput = z.infer<typeof cancelPenarikanSchema>;