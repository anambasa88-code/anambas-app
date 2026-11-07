import { db } from "@/db";
import { sql, type SQL } from "drizzle-orm";

export const toNum = (v: unknown): number => {
  if (v === null || v === undefined) return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
};

export type DashboardDateOpts = {
  startDate?: string;
  endDate?: string;
};

export const buildDateFilter = (
  column: string,
  startDate?: string,
  endDate?: string,
): SQL => {
  const clauses: SQL[] = [];
  if (startDate) {
    clauses.push(
      sql`${sql.raw(column)} >= ${new Date(`${startDate}T00:00:00.000Z`)}::timestamptz`,
    );
  }
  if (endDate) {
    clauses.push(
      sql`${sql.raw(column)} <= ${new Date(`${endDate}T23:59:59.999Z`)}::timestamptz`,
    );
  }
  if (clauses.length === 0) return sql``;
  return sql` AND ${sql.join(clauses, sql` AND `)}`;
};

export const buildGenderBreakdown = (
  counts: Record<string, number>,
  total: number,
): Record<string, { jumlah: number; persen: string }> => {
  const result: Record<string, { jumlah: number; persen: string }> = {};
  for (const [gender, count] of Object.entries(counts)) {
    result[gender] = {
      jumlah: count,
      persen: total > 0 ? ((count / total) * 100).toFixed(2) : "0.00",
    };
  }
  return result;
};

export type SampahTerkumpulItem = {
  barang_id: number;
  nama_sampah: string;
  kategori_utama: string;
  total_berat: number;
  total_transaksi: number;
};

type SampahTerkumpulRow = {
  barang_id: number;
  nama_sampah: string;
  kategori_utama: string;
  total_berat: string;
  total_transaksi: number;
};

export async function fetchSampahTerkumpul(
  opts: { unitId?: number } & DashboardDateOpts,
): Promise<SampahTerkumpulItem[]> {
  const dateFilter = buildDateFilter("ts.waktu", opts.startDate, opts.endDate);
  const unitFilter =
    opts.unitId !== undefined && opts.unitId !== null
      ? sql` AND u.bank_sampah_id = ${opts.unitId}`
      : sql``;

  const rows = await db.execute<SampahTerkumpulRow>(sql`
    SELECT
      ds.barang_id,
      MAX(ms.nama_barang) AS nama_sampah,
      ms.kategori_utama,
      SUM(ds.berat) AS total_berat,
      COUNT(ds.id)::int AS total_transaksi
    FROM detail_setor ds
    JOIN transaksi_setor ts ON ds.setor_id = ts.id_setor
    JOIN users u ON ts.nasabah_id = u.id_user
    JOIN master_sampah ms ON ds.barang_id = ms.id_barang
    WHERE ts.is_cancelled = false${unitFilter}${dateFilter}
    GROUP BY ds.barang_id, ms.kategori_utama
    ORDER BY total_berat DESC
  `);

  return rows.rows.map((r) => ({
    barang_id: toNum(r.barang_id),
    nama_sampah: r.nama_sampah,
    kategori_utama: r.kategori_utama,
    total_berat: toNum(r.total_berat),
    total_transaksi: toNum(r.total_transaksi),
  }));
}