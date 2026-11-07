import { z } from "zod";

export const unitIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const updateUnitSchema = z
  .object({
    alamat_unit: z.string().trim().min(1).max(500).optional(),
    nama_unit: z.string().optional(),
  })
  .refine((v) => v.alamat_unit !== undefined || v.nama_unit !== undefined, {
    message: "Tidak ada field yang diubah",
  });

export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;