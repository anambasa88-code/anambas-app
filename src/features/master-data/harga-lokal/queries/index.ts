import { db } from "@/db";
import { hargaLokalUnit, masterSampah } from "@/db/schema";
import { eq } from "drizzle-orm";

export type HargaLokalRow = {
  id_harga_lokal: number;
  barang_id: number;
  bank_sampah_id: number;
  harga_lokal: string;
  barang: {
    nama_barang: string;
    kategori_utama: string;
    harga_pusat: string;
    batas_atas: string;
    batas_bawah: string;
  };
};

export async function getHargaLokalByUnit(
  unitId: number,
): Promise<HargaLokalRow[]> {
  return await db
    .select({
      id_harga_lokal: hargaLokalUnit.id_harga_lokal,
      barang_id: hargaLokalUnit.barang_id,
      bank_sampah_id: hargaLokalUnit.bank_sampah_id,
      harga_lokal: hargaLokalUnit.harga_lokal,
      barang: {
        nama_barang: masterSampah.nama_barang,
        kategori_utama: masterSampah.kategori_utama,
        harga_pusat: masterSampah.harga_pusat,
        batas_atas: masterSampah.batas_atas,
        batas_bawah: masterSampah.batas_bawah,
      },
    })
    .from(hargaLokalUnit)
    .innerJoin(masterSampah, eq(hargaLokalUnit.barang_id, masterSampah.id_barang))
    .where(eq(hargaLokalUnit.bank_sampah_id, unitId));
}