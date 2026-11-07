import { db } from "@/db";
import { masterSampah } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import type { SetorItemInput } from "../schema";

export type BarangRow = {
  id_barang: number;
  nama_barang: string;
  harga_pusat: string;
  batas_bawah: string;
  batas_atas: string;
};

export async function getBarangByIds(ids: number[]): Promise<BarangRow[]> {
  if (ids.length === 0) return [];
  return await db
    .select({
      id_barang: masterSampah.id_barang,
      nama_barang: masterSampah.nama_barang,
      harga_pusat: masterSampah.harga_pusat,
      batas_bawah: masterSampah.batas_bawah,
      batas_atas: masterSampah.batas_atas,
    })
    .from(masterSampah)
    .where(inArray(masterSampah.id_barang, ids));
}

export function resolveHargaFinal(item: SetorItemInput, barang: BarangRow) {
  if (item.tipe_harga === "SISTEM") return Number(barang.harga_pusat);
  if (item.tipe_harga === "LOKAL")
    return Number(item.harga_lokal ?? barang.harga_pusat);

  const customVal = Number(item.harga_manual);
  if (
    Number.isNaN(customVal) ||
    customVal < Number(barang.batas_bawah) ||
    customVal > Number(barang.batas_atas)
  ) {
    throw new AppError(
      `Harga ${barang.nama_barang} (Rp${customVal}) melampaui batas resmi!`,
      400,
      "HARGA_DI_LUAR_BATAS",
    );
  }
  return customVal;
}