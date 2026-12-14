import { db } from "@/db";
import { masterSampah, hargaLokalUnit } from "@/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import type { SetorItemInput } from "../schema";

export type BarangRow = {
  id_barang: number;
  nama_barang: string;
  harga_pusat: string;
  harga_lokal: string | null;
  batas_bawah: string;
  batas_atas: string;
};

export async function getBarangByIds(
  ids: number[],
  bankSampahId: number | null,
): Promise<BarangRow[]> {
  if (ids.length === 0) return [];

  const query = db
    .select({
      id_barang: masterSampah.id_barang,
      nama_barang: masterSampah.nama_barang,
      harga_pusat: masterSampah.harga_pusat,
      harga_lokal: bankSampahId
        ? hargaLokalUnit.harga_lokal
        : sql<string | null>`null`,
      batas_bawah: masterSampah.batas_bawah,
      batas_atas: masterSampah.batas_atas,
    })
    .from(masterSampah);

  if (bankSampahId) {
    query.leftJoin(
      hargaLokalUnit,
      and(
        eq(hargaLokalUnit.barang_id, masterSampah.id_barang),
        eq(hargaLokalUnit.bank_sampah_id, bankSampahId),
      ),
    );
  }

  return await query.where(inArray(masterSampah.id_barang, ids));
}

export function resolveHargaFinal(item: SetorItemInput, barang: BarangRow) {
  if (item.tipe_harga === "SISTEM") return Number(barang.harga_pusat);

  if (item.tipe_harga === "LOKAL") {
    if (!barang.harga_lokal) {
      throw new AppError(
        `Harga lokal untuk ${barang.nama_barang} belum diatur pada unit ini`,
        400,
        "HARGA_LOKAL_BELUM_DIATUR",
      );
    }
    return Number(barang.harga_lokal);
  }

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
