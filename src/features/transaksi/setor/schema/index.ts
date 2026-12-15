import { z } from "zod";
import { TIPE_SETORAN_VALUES, METODE_BAYAR_VALUES } from "@/db/enums";

export const setorItemSchema = z.object({
  barang_id: z.coerce.number().int().positive(),
  berat: z.coerce.number().positive(),
  tipe_harga: z.enum(["SISTEM", "LOKAL", "CUSTOM"]),
  harga_lokal: z.coerce.number().nonnegative().optional(),
  harga_manual: z.coerce.number().nonnegative().optional(),
  tipe_setoran: z.enum(TIPE_SETORAN_VALUES),
});

export const createSetoranSchema = z.object({
  client_tx_id: z.string().uuid().optional(),
  waktu: z.string().datetime({ offset: true }).optional(),
  nasabah_id: z.coerce.number().int().positive(),
  items: z.array(setorItemSchema).min(1, "Tidak ada item sampah untuk disetor"),
  metode_bayar: z.enum(METODE_BAYAR_VALUES).default("TABUNG"),
  catatan_petugas: z.string().optional().default(""),
});

export const cancelSetoranSchema = z.object({
  id_setor: z.string().min(1),
  alasan_batal: z.string().trim().min(1, "Alasan pembatalan harus diisi"),
});

export type SetorItemInput = z.infer<typeof setorItemSchema>;
export type CreateSetoranInput = z.infer<typeof createSetoranSchema>;
export type CancelSetoranInput = z.infer<typeof cancelSetoranSchema>;
