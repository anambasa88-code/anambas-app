import { z } from "zod";
import { JENIS_KELAMIN_VALUES } from "@/db/enums";

const jenisKelaminInput = z
  .union([z.enum(["L", "P"]), z.enum(JENIS_KELAMIN_VALUES)])
  .transform(
    (v): (typeof JENIS_KELAMIN_VALUES)[number] =>
      v === "L" ? "LAKI_LAKI" : v === "P" ? "PEREMPUAN" : v,
  );

const nikOptional = z
  .string()
  .trim()
  .refine((v) => v === "" || v.length === 16, {
    message: "NIK harus berjumlah tepat 16 digit.",
  })
  .optional()
  .transform((v) => (v && v !== "" ? v : null));

export const createPetugasSchema = z.object({
  nama_lengkap: z.string().trim().min(1, "Nama lengkap wajib diisi"),
  unit_id: z.coerce.number().int().positive("Unit Bank Sampah wajib dipilih"),
  jenis_kelamin: jenisKelaminInput,
  nik: nikOptional,
});

export const updatePetugasSchema = z.object({
  nama_lengkap: z.string().trim().min(1).optional(),
  jenis_kelamin: jenisKelaminInput.optional(),
  nik: nikOptional,
});

export const listPetugasQuerySchema = z.object({
  search: z.string().trim().optional().default(""),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  unitId: z.coerce.number().int().positive().optional(),
});

export type CreatePetugasInput = z.infer<typeof createPetugasSchema>;
export type UpdatePetugasInput = z.infer<typeof updatePetugasSchema>;
export type ListPetugasQuery = z.infer<typeof listPetugasQuerySchema>;