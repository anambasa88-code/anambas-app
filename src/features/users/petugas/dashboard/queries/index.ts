import { db } from "@/db";
import { sql } from "drizzle-orm";
import {
  toNum,
  buildDateFilter,
  buildGenderBreakdown,
  fetchSampahTerkumpul,
  type SampahTerkumpulItem,
} from "@/features/users/shared/dashboard/helpers";
import type { PetugasDashboardQuery } from "../schema";

export type PetugasDashboardResult = {
  total_kg: number;
  total_rp: number;
  per_tipe: Record<string, number>;
  per_kategori: Record<string, number>;
  total_nasabah: number;
  gender_breakdown: Record<string, { jumlah: number; persen: string }>;
  total_transaksi_setor: number;
  total_transaksi_tarik: number;
  transaksi_metode_bayar: Record<string, number>;
  perputaran_uang_per_metode: Record<string, number>;
  total_penarikan_rp: number;
  saldo_aktif: number;
  sampah_terkumpul: SampahTerkumpulItem[];
};

export async function getPetugasDashboard(
  unitId: number,
  opts: PetugasDashboardQuery,
): Promise<PetugasDashboardResult> {
  const dateFilterTs = buildDateFilter("ts.waktu", opts.startDate, opts.endDate);
  const dateFilterTt = buildDateFilter("tt.waktu", opts.startDate, opts.endDate);

  const [userRes, setorRes, tarikRes, detailRes, sampahTerkumpul] =
    await Promise.all([
      db.execute<{
        jenis_kelamin: string | null;
        count_user: number;
        sum_saldo: string;
      }>(sql`
        SELECT jenis_kelamin, COUNT(id_user)::int AS count_user, SUM(total_saldo) AS sum_saldo
        FROM users
        WHERE bank_sampah_id = ${unitId} AND peran = 'NASABAH'
        GROUP BY jenis_kelamin
      `),
      db.execute<{
        metode_bayar: string;
        count_setor: number;
        sum_rp: string;
      }>(sql`
        SELECT ts.metode_bayar, COUNT(ts.id_setor)::int AS count_setor, SUM(ts.total_rp) AS sum_rp
        FROM transaksi_setor ts
        JOIN users u ON ts.nasabah_id = u.id_user
        WHERE u.bank_sampah_id = ${unitId} AND ts.is_cancelled = false${dateFilterTs}
        GROUP BY ts.metode_bayar
      `),
      db.execute<{ count_tarik: number; sum_tarik: string }>(sql`
        SELECT COUNT(tt.id_tarik)::int AS count_tarik, SUM(tt.jumlah_tarik) AS sum_tarik
        FROM transaksi_tarik tt
        JOIN users u ON tt.nasabah_id = u.id_user
        WHERE u.bank_sampah_id = ${unitId} AND tt.status != 'DIBATALKAN'${dateFilterTt}
      `),
      db.execute<{
        tipe_setoran: string;
        kategori_utama: string;
        sum_berat: string;
      }>(sql`
        SELECT ds.tipe_setoran, ms.kategori_utama, SUM(ds.berat) AS sum_berat
        FROM detail_setor ds
        JOIN transaksi_setor ts ON ds.setor_id = ts.id_setor
        JOIN users u ON ts.nasabah_id = u.id_user
        JOIN master_sampah ms ON ds.barang_id = ms.id_barang
        WHERE u.bank_sampah_id = ${unitId} AND ts.is_cancelled = false${dateFilterTs}
        GROUP BY ds.tipe_setoran, ms.kategori_utama
      `),
      fetchSampahTerkumpul({ unitId, ...opts }),
    ]);

  let totalNasabah = 0;
  let saldoAktif = 0;
  const genderCounts: Record<string, number> = {};
  for (const row of userRes.rows) {
    const count = toNum(row.count_user);
    totalNasabah += count;
    saldoAktif += toNum(row.sum_saldo);
    if (row.jenis_kelamin) genderCounts[row.jenis_kelamin] = count;
  }

  let totalKg = 0;
  const perTipe: Record<string, number> = {};
  const perKategori: Record<string, number> = {};
  for (const row of detailRes.rows) {
    const berat = toNum(row.sum_berat);
    totalKg += berat;
    perTipe[row.tipe_setoran] = (perTipe[row.tipe_setoran] || 0) + berat;
    perKategori[row.kategori_utama] =
      (perKategori[row.kategori_utama] || 0) + berat;
  }

  let totalTransaksiSetor = 0;
  let totalRp = 0;
  const transaksiMetodeBayar: Record<string, number> = {};
  const perputaranUangPerMetode: Record<string, number> = {};
  for (const row of setorRes.rows) {
    const count = toNum(row.count_setor);
    const sumRp = toNum(row.sum_rp);
    totalTransaksiSetor += count;
    totalRp += sumRp;
    transaksiMetodeBayar[row.metode_bayar] = count;
    perputaranUangPerMetode[row.metode_bayar] = sumRp;
  }

  const tarikRow = tarikRes.rows[0] ?? {};

  return {
    total_kg: totalKg,
    total_rp: totalRp,
    per_tipe: perTipe,
    per_kategori: perKategori,
    total_nasabah: totalNasabah,
    gender_breakdown: buildGenderBreakdown(genderCounts, totalNasabah),
    total_transaksi_setor: totalTransaksiSetor,
    total_transaksi_tarik: toNum(tarikRow.count_tarik),
    transaksi_metode_bayar: transaksiMetodeBayar,
    perputaran_uang_per_metode: perputaranUangPerMetode,
    total_penarikan_rp: toNum(tarikRow.sum_tarik),
    saldo_aktif: saldoAktif,
    sampah_terkumpul: sampahTerkumpul,
  };
}