import { z } from "zod";

export const MAX_NOMINAL = 100_000_000;

export const createAdjustmentSchema = z.object({
  client_tx_id: z.string().uuid().optional(),
  waktu: z.string().datetime({ offset: true }).optional(),
  nasabah_id: z.coerce.number().int().positive("ID nasabah wajib diisi"),
  jenis_aksi: z.enum(["TAMBAH", "KURANG"]),
  nominal: z.coerce
    .number()
    .positive("Nominal harus lebih dari 0")
    .max(MAX_NOMINAL, `Nominal maksimal ${MAX_NOMINAL}`),
  alasan: z.string().trim().min(1, "Alasan perubahan saldo wajib diisi"),
});

export const adjustmentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().default(""),
  bank_sampah_id: z.coerce.number().int().positive().optional(),
});

export type AdjustmentListInput = z.infer<typeof adjustmentListQuerySchema>;
export type CreateAdjustmentInput = z.infer<typeof createAdjustmentSchema>;
