import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { masterSampah, hargaLokalUnit } from "@/db/schema";
import { NotFoundError } from "@/lib/errors";
import type { ListMasterSampahQuery } from "../schema";

function transform(item: {
  id_barang: number;
  kategori_utama: string;
  nama_barang: string;
  keterangan_pusat: string;
  harga_pusat: string;
  batas_atas: string;
  batas_bawah: string;
  is_active: boolean;
  harga_lokal: string | null;
}) {
  const hargaPusat = parseFloat(item.harga_pusat);
  const hargaLokal = item.harga_lokal ? parseFloat(item.harga_lokal) : null;
  return {
    id_barang: item.id_barang,
    kategori_utama: item.kategori_utama,
    nama_barang: item.nama_barang,
    keterangan_pusat: item.keterangan_pusat,
    harga_aktif: hargaLokal ?? hargaPusat,
    harga_pusat: hargaPusat,
    harga_lokal: hargaLokal,
    batas_atas: parseFloat(item.batas_atas),
    batas_bawah: parseFloat(item.batas_bawah),
    is_active: item.is_active,
  };
}

export async function listMasterSampah(params: ListMasterSampahQuery) {
  const { showAll, page, limit, search, category, unitId } = params;

  const conditions = [];
  if (!showAll) conditions.push(eq(masterSampah.is_active, true));

  // Filter kategori langsung di SQL jika bukan "SEMUA"
  // Casting tipe variabel `category` ke `string` agar TypeScript mengizinkan perbandingan dengan "SEMUA"
  const selectedCategory = category as string | undefined;

  if (selectedCategory && selectedCategory !== "SEMUA") {
    conditions.push(eq(masterSampah.kategori_utama, category as any));
  }

  // Filter pencarian teks langsung di SQL
  if (search) {
    const term = `%${search}%`;
    conditions.push(
      or(
        ilike(masterSampah.nama_barang, term),
        ilike(masterSampah.keterangan_pusat, term),
      )!,
    );
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const baseSelect = {
    id_barang: masterSampah.id_barang,
    kategori_utama: masterSampah.kategori_utama,
    nama_barang: masterSampah.nama_barang,
    keterangan_pusat: masterSampah.keterangan_pusat,
    harga_pusat: masterSampah.harga_pusat,
    batas_atas: masterSampah.batas_atas,
    batas_bawah: masterSampah.batas_bawah,
    is_active: masterSampah.is_active,
  };

  const query = db
    .select(
      unitId
        ? { ...baseSelect, harga_lokal: hargaLokalUnit.harga_lokal }
        : { ...baseSelect, harga_lokal: masterSampah.harga_pusat },
    )
    .from(masterSampah);

  if (unitId) {
    query.leftJoin(
      hargaLokalUnit,
      and(
        eq(hargaLokalUnit.barang_id, masterSampah.id_barang),
        eq(hargaLokalUnit.bank_sampah_id, unitId),
      ),
    );
  }

  query.where(where);
  query.orderBy(asc(masterSampah.kategori_utama), asc(masterSampah.nama_barang));

  if (limit > 0) {
    query.limit(limit).offset((page - 1) * limit);
  }

  const [rows, totalRow] = await Promise.all([
    query,
    db.select({ total: count() }).from(masterSampah).where(where),
  ]);

  const data = (rows as Array<Parameters<typeof transform>[0]>).map(transform);
  const total = Number(totalRow[0]?.total ?? 0);

  return { data, total, page, limit };
}

export async function getMasterSampahById(id: number, unitId?: number) {
  const baseSelect = {
    id_barang: masterSampah.id_barang,
    kategori_utama: masterSampah.kategori_utama,
    nama_barang: masterSampah.nama_barang,
    keterangan_pusat: masterSampah.keterangan_pusat,
    harga_pusat: masterSampah.harga_pusat,
    batas_atas: masterSampah.batas_atas,
    batas_bawah: masterSampah.batas_bawah,
    is_active: masterSampah.is_active,
  };

  const query = db
    .select(
      unitId
        ? { ...baseSelect, harga_lokal: hargaLokalUnit.harga_lokal }
        : { ...baseSelect, harga_lokal: masterSampah.harga_pusat },
    )
    .from(masterSampah);

  if (unitId) {
    query.leftJoin(
      hargaLokalUnit,
      and(
        eq(hargaLokalUnit.barang_id, masterSampah.id_barang),
        eq(hargaLokalUnit.bank_sampah_id, unitId),
      ),
    );
  }

  const [item] = await query.where(eq(masterSampah.id_barang, id)).limit(1);

  if (!item) {
    throw new NotFoundError("Data master sampah tidak ditemukan");
  }

  return transform(item);
}