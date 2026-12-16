import { db } from "@/db";
import { sql } from "drizzle-orm";

const toNum = (val: unknown): number => {
  if (val === null || val === undefined) return 0;
  const n = Number(val);
  return Number.isNaN(n) ? 0 : n;
};

export type NasabahDashboard = {
  total_kg: number;
  total_rp: number;
  per_tipe: Record<string, number>;
  per_kategori: Record<string, number>;
  total_transaksi_setor: number;
  total_transaksi_tarik: number;
  transaksi_metode_bayar: Record<string, number>;
  perputaran_uang_per_metode: Record<string, number>;
  total_penarikan_rp: number;
  saldo_aktif: number;
  periode: null;
};

export async function getNasabahDashboard(
  nasabahId: number,
): Promise<NasabahDashboard> {
  const [saldoRes, setorRes, tarikRes, detailRes] = await Promise.all([
    db.execute<{ total_saldo: string }>(sql`
      SELECT total_saldo FROM users WHERE id_user = ${nasabahId} LIMIT 1
    `),
    db.execute<{
      metode_bayar: string;
      count_setor: number;
      sum_rp: string;
    }>(sql`
      SELECT
        ts.metode_bayar,
        COUNT(ts.id_setor)::int AS count_setor,
        SUM(ts.total_rp) AS sum_rp
      FROM transaksi_setor ts
      WHERE ts.nasabah_id = ${nasabahId} AND ts.is_cancelled = false
      GROUP BY ts.metode_bayar
    `),
    db.execute<{ count_tarik: number; sum_tarik: string }>(sql`
      SELECT
        COUNT(tt.id_tarik)::int AS count_tarik,
        SUM(tt.jumlah_tarik) AS sum_tarik
      FROM transaksi_tarik tt
      WHERE tt.nasabah_id = ${nasabahId} AND tt.status != 'DIBATALKAN'
    `),
    db.execute<{
      tipe_setoran: string;
      kategori_utama: string;
      sum_berat: string;
    }>(sql`
      SELECT
        ds.tipe_setoran,
        ms.kategori_utama,
        SUM(ds.berat) AS sum_berat
      FROM detail_setor ds
      JOIN transaksi_setor ts ON ds.setor_id = ts.id_setor
      JOIN master_sampah ms ON ds.barang_id = ms.id_barang
      WHERE ts.nasabah_id = ${nasabahId} AND ts.is_cancelled = false
      GROUP BY ds.tipe_setoran, ms.kategori_utama
    `),
  ]);

  let totalKg = 0;
  const perTipe: Record<string, number> = {};
  const perKategori: Record<string, number> = {};
  for (const row of detailRes.rows) {
    const berat = toNum(row.sum_berat);
    totalKg += berat;
    if (row.tipe_setoran) {
      perTipe[row.tipe_setoran] = (perTipe[row.tipe_setoran] || 0) + berat;
    }
    if (row.kategori_utama) {
      perKategori[row.kategori_utama] =
        (perKategori[row.kategori_utama] || 0) + berat;
    }
  }

  let totalTransaksiSetor = 0;
  const transaksiMetodeBayar: Record<string, number> = {};
  const perputaranUangPerMetode: Record<string, number> = {};
  let tabungRp = 0;
  for (const row of setorRes.rows) {
    const count = toNum(row.count_setor);
    const sumRp = toNum(row.sum_rp);
    totalTransaksiSetor += count;
    transaksiMetodeBayar[row.metode_bayar] = count;
    perputaranUangPerMetode[row.metode_bayar] = sumRp;
    if (row.metode_bayar === "TABUNG") tabungRp += sumRp;
  }

  const tarikRow = tarikRes.rows[0];
  const saldoRow = saldoRes.rows[0];

  return {
    total_kg: totalKg,
    total_rp: tabungRp,
    per_tipe: perTipe,
    per_kategori: perKategori,
    total_transaksi_setor: totalTransaksiSetor,
    total_transaksi_tarik: toNum(tarikRow?.count_tarik),
    transaksi_metode_bayar: transaksiMetodeBayar,
    perputaran_uang_per_metode: perputaranUangPerMetode,
    total_penarikan_rp: toNum(tarikRow?.sum_tarik),
    saldo_aktif: toNum(saldoRow?.total_saldo),
    periode: null,
  };
}
