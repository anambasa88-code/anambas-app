import { z } from "zod";
import { KATEGORI_UTAMA_VALUES } from "@/db/enums";

export const daftarTransaksiQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    tipe: z.enum(["ALL", "SETOR", "TARIK"]).default("ALL"),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    nasabahId: z.coerce.number().int().positive().optional(),
    kategori: z.enum(["ALL", ...KATEGORI_UTAMA_VALUES]).default("ALL"),
    status: z.enum(["ALL", "SUKSES", "BATAL"]).default("ALL"),
  })
  .refine(
    (q) => !(q.tipe === "TARIK" && q.kategori !== "ALL"),
    { message: "Filter kategori tidak berlaku untuk tipe TARIK", path: ["kategori"] }
  )
  .refine(
    (q) => !(q.startDate && q.endDate && q.startDate > q.endDate),
    { message: "startDate tidak boleh lebih besar dari endDate", path: ["startDate"] }
  );

export type DaftarTransaksiInput = z.infer<typeof daftarTransaksiQuerySchema>;