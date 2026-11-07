import { z } from "zod";

// Enum sesuai db/schema.js
import { JENIS_KELAMIN_VALUES } from "@/db/enums";

export const jenisKelaminEnum = z.enum(JENIS_KELAMIN_VALUES);


const jenisKelaminInput = z
  .union([z.enum(["L", "P"]), jenisKelaminEnum])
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

// CREATE nasabah (dipanggil petugas/admin)
export const createNasabahSchema = z.object({
  nama_lengkap: z.string().trim().min(1, "Nama lengkap wajib diisi"),
  unit_id: z.coerce.number().int().positive("Unit ID harus dipilih."),
  nik: nikOptional,
  jenis_kelamin: jenisKelaminInput,
  alamat: z.string().trim().optional().transform((v) => v || null),
  desa: z.string().trim().optional().transform((v) => v || null),
});

// UPDATE nasabah
export const updateNasabahSchema = z.object({
  nama_lengkap: z.string().trim().min(1).optional(),
  alamat: z.string().trim().optional().transform((v) => v || null),
  desa: z.string().trim().optional().transform((v) => v || null),
  nik: nikOptional,
  jenis_kelamin: jenisKelaminInput.optional(),
});

// LIST nasabah (query params)
export const listNasabahQuerySchema = z.object({
  unitId: z.coerce.number().int().positive(),
  search: z.string().trim().optional().default(""),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateNasabahInput = z.infer<typeof createNasabahSchema>;
export type UpdateNasabahInput = z.infer<typeof updateNasabahSchema>;
export type ListNasabahQuery = z.infer<typeof listNasabahQuerySchema>;