import { z } from "zod";

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

export const petugasDashboardQuerySchema = z
  .object({
    startDate: dateOnly.optional(),
    endDate: dateOnly.optional(),
  })
  .refine(
    (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
    { message: "startDate tidak boleh lebih besar dari endDate" },
  );

export type PetugasDashboardQuery = z.infer<typeof petugasDashboardQuerySchema>;