import { z } from "zod";
import { KATEGORI_UTAMA_VALUES } from "@/db/enums";

export const kategoriUtamaValues = KATEGORI_UTAMA_VALUES;
export const kategoriUtamaSchema = z.enum(kategoriUtamaValues);

export const listMasterSampahQuerySchema = z.object({
  showAll: z.coerce.boolean().default(false),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(0).max(1000).default(500),
  search: z.string().trim().optional().default(""),
  category: kategoriUtamaSchema.optional(),
  unitId: z.coerce.number().int().positive().optional(),
});

export const createMasterSampahSchema = z
  .object({
    nama_barang: z.string().trim().min(1, "Nama barang wajib diisi"),
    kategori_utama: kategoriUtamaSchema,
    keterangan_pusat: z.string().trim().optional().default(""),
    harga_pusat: z.coerce.number().positive("Harga pusat harus lebih dari 0"),
    batas_atas: z.coerce.number().positive("Batas atas wajib diisi"),
    batas_bawah: z.coerce.number().positive("Batas bawah wajib diisi"),
  })
  .refine((d) => d.batas_bawah <= d.batas_atas, {
    message: "Batas bawah tidak boleh lebih besar dari batas atas",
    path: ["batas_bawah"],
  });

export const updateMasterSampahSchema = z
  .object({
    nama_barang: z.string().trim().min(1).optional(),
    // kategori_utama sengaja tidak ada: tidak boleh diubah
    keterangan_pusat: z.string().trim().optional(),
    harga_pusat: z.coerce.number().positive().optional(),
    batas_atas: z.coerce.number().positive().optional(),
    batas_bawah: z.coerce.number().positive().optional(),
    is_active: z.boolean().optional(),
  })
  .refine(
    (d) =>
      d.batas_bawah === undefined ||
      d.batas_atas === undefined ||
      d.batas_bawah <= d.batas_atas,
    {
      message: "Batas bawah tidak boleh lebih besar dari batas atas",
      path: ["batas_bawah"],
    },
  );

export type ListMasterSampahQuery = z.infer<typeof listMasterSampahQuerySchema>;
export type CreateMasterSampahInput = z.infer<typeof createMasterSampahSchema>;
export type UpdateMasterSampahInput = z.infer<typeof updateMasterSampahSchema>;