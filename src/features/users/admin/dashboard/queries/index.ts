import { db } from "@/db";
import { unitBankSampah } from "@/db/schema";
import { sql } from "drizzle-orm";
import {
  toNum,
  buildDateFilter,
  buildGenderBreakdown,
  fetchSampahTerkumpul,
  type SampahTerkumpulItem,
} from "@/features/users/shared/dashboard/helpers";
import type { AdminDashboardQuery } from "../schema";

type GenderBreakdown = Record<string, { jumlah: number; persen: string }>;

type UnitAggregate = {
  unit_id: number;
  nama_unit: string;
  total_kg: number;
  total_rp: number;
  total_nasabah: number;
  total_transaksi_setor: number;
  total_transaksi_tarik: number;
  per_tipe: Record<string, number>;
  per_kategori: Record<string, number>;
  gender_breakdown: GenderBreakdown;
  transaksi_metode_bayar: Record<string, number>;
  perputaran_uang_per_metode: Record<string, number>;
  total_penarikan_rp: number;
  saldo_aktif: number;
};

export type TrendItem = {
  periode: string; // Format YYYY-MM-DD (WIB)
  total_kg: number;
  total_rp: number;
  total_setor: number;
  total_tarik_rp: number;
};

export type AdminGlobalSummaryResult = {
  global: Omit<UnitAggregate, "unit_id" | "nama_unit"> & {
    sampah_terkumpul: SampahTerkumpulItem[];
  };
  per_unit: UnitAggregate[];
  trend: TrendItem[];
};

export async function getAdminGlobalSummary(
  opts: AdminDashboardQuery,
): Promise<AdminGlobalSummaryResult> {
  const dateFilterTs = buildDateFilter("ts.waktu", opts.startDate, opts.endDate);
  const dateFilterTt = buildDateFilter("tt.waktu", opts.startDate, opts.endDate);

  const truncUnit =
    opts.granularity === "month"
      ? sql.raw("'month'")
      : opts.granularity === "week"
        ? sql.raw("'week'")
        : sql.raw("'day'");

  const [
    units,
    userRes,
    setorRes,
    tarikRes,
    detailRes,
    sampahTerkumpul,
    trendSetorRes,
    trendTarikRes,
  ] = await Promise.all([
    db
      .select({
        id_unit: unitBankSampah.id_unit,
        nama_unit: unitBankSampah.nama_unit,
      })
      .from(unitBankSampah)
      .orderBy(unitBankSampah.id_unit),
    db.execute<{
      bank_sampah_id: number | null;
      jenis_kelamin: string | null;
      count_user: number;
      sum_saldo: string;
    }>(sql`
      SELECT bank_sampah_id, jenis_kelamin,
             COUNT(id_user)::int AS count_user, SUM(total_saldo) AS sum_saldo
      FROM users
      WHERE peran = 'NASABAH'
      GROUP BY bank_sampah_id, jenis_kelamin
    `),
    db.execute<{
      bank_sampah_id: number | null;
      metode_bayar: string;
      count_setor: number;
      sum_rp: string;
    }>(sql`
      SELECT u.bank_sampah_id, ts.metode_bayar,
             COUNT(ts.id_setor)::int AS count_setor, SUM(ts.total_rp) AS sum_rp
      FROM transaksi_setor ts
      JOIN users u ON ts.nasabah_id = u.id_user
      WHERE ts.is_cancelled = false${dateFilterTs}
      GROUP BY u.bank_sampah_id, ts.metode_bayar
    `),
    db.execute<{
      bank_sampah_id: number | null;
      count_tarik: number;
      sum_tarik: string;
    }>(sql`
      SELECT u.bank_sampah_id,
             COUNT(tt.id_tarik)::int AS count_tarik, SUM(tt.jumlah_tarik) AS sum_tarik
      FROM transaksi_tarik tt
      JOIN users u ON tt.nasabah_id = u.id_user
      WHERE tt.status != 'DIBATALKAN'${dateFilterTt}
      GROUP BY u.bank_sampah_id
    `),
    db.execute<{
      bank_sampah_id: number | null;
      tipe_setoran: string;
      kategori_utama: string;
      sum_berat: string;
    }>(sql`
      SELECT u.bank_sampah_id, ds.tipe_setoran, ms.kategori_utama,
             SUM(ds.berat) AS sum_berat
      FROM detail_setor ds
      JOIN transaksi_setor ts ON ds.setor_id = ts.id_setor
      JOIN users u ON ts.nasabah_id = u.id_user
      JOIN master_sampah ms ON ds.barang_id = ms.id_barang
      WHERE ts.is_cancelled = false${dateFilterTs}
      GROUP BY u.bank_sampah_id, ds.tipe_setoran, ms.kategori_utama
    `),
    fetchSampahTerkumpul(opts),
    db.execute<{
      periode: string;
      total_kg: string;
      total_rp: string;
      total_setor: number;
    }>(sql`
      SELECT
        TO_CHAR(DATE_TRUNC(${truncUnit}, ts.waktu AT TIME ZONE 'Asia/Jakarta'), 'YYYY-MM-DD') AS periode,
        COALESCE(SUM(ds_agg.berat_setor), 0) AS total_kg,
        COALESCE(SUM(ts.total_rp), 0) AS total_rp,
        COUNT(ts.id_setor)::int AS total_setor
      FROM transaksi_setor ts
      LEFT JOIN (
        SELECT setor_id, SUM(berat) AS berat_setor
        FROM detail_setor
        GROUP BY setor_id
      ) ds_agg ON ds_agg.setor_id = ts.id_setor
      WHERE ts.is_cancelled = false${dateFilterTs}
      GROUP BY 1
      ORDER BY 1 ASC
    `),
    db.execute<{
      periode: string;
      total_tarik_rp: string;
    }>(sql`
      SELECT
        TO_CHAR(DATE_TRUNC(${truncUnit}, tt.waktu AT TIME ZONE 'Asia/Jakarta'), 'YYYY-MM-DD') AS periode,
        COALESCE(SUM(tt.jumlah_tarik), 0) AS total_tarik_rp
      FROM transaksi_tarik tt
      WHERE tt.status != 'DIBATALKAN'${dateFilterTt}
      GROUP BY 1
      ORDER BY 1 ASC
    `),
  ]);

  const unitMap = new Map<number, UnitAggregate>();
  const unitGenderMap = new Map<number, Record<string, number>>();

  for (const unit of units) {
    unitMap.set(unit.id_unit, {
      unit_id: unit.id_unit,
      nama_unit: unit.nama_unit,
      total_kg: 0,
      total_rp: 0,
      total_nasabah: 0,
      total_transaksi_setor: 0,
      total_transaksi_tarik: 0,
      per_tipe: {},
      per_kategori: {},
      gender_breakdown: {},
      transaksi_metode_bayar: {},
      perputaran_uang_per_metode: {},
      total_penarikan_rp: 0,
      saldo_aktif: 0,
    });
    unitGenderMap.set(unit.id_unit, {});
  }

  const globalData = {
    total_kg: 0,
    total_rp: 0,
    total_nasabah: 0,
    total_transaksi_setor: 0,
    total_transaksi_tarik: 0,
    per_tipe: {} as Record<string, number>,
    per_kategori: {} as Record<string, number>,
    gender_breakdown: {} as GenderBreakdown,
    transaksi_metode_bayar: {} as Record<string, number>,
    perputaran_uang_per_metode: {} as Record<string, number>,
    total_penarikan_rp: 0,
    saldo_aktif: 0,
  };
  const globalGenderCounts: Record<string, number> = {};

  for (const row of userRes.rows) {
    const count = toNum(row.count_user);
    const saldo = toNum(row.sum_saldo);
    const unitId = row.bank_sampah_id;

    globalData.total_nasabah += count;
    globalData.saldo_aktif += saldo;
    if (row.jenis_kelamin) {
      globalGenderCounts[row.jenis_kelamin] =
        (globalGenderCounts[row.jenis_kelamin] || 0) + count;
    }

    if (unitId !== null && unitMap.has(unitId)) {
      const u = unitMap.get(unitId)!;
      u.total_nasabah += count;
      u.saldo_aktif += saldo;
      const gMap = unitGenderMap.get(unitId)!;
      if (row.jenis_kelamin) {
        gMap[row.jenis_kelamin] = (gMap[row.jenis_kelamin] || 0) + count;
      }
    }
  }

  for (const row of setorRes.rows) {
    const count = toNum(row.count_setor);
    const sumRp = toNum(row.sum_rp);
    const unitId = row.bank_sampah_id;
    const metode = row.metode_bayar;

    globalData.total_transaksi_setor += count;
    globalData.total_rp += sumRp;
    globalData.transaksi_metode_bayar[metode] =
      (globalData.transaksi_metode_bayar[metode] || 0) + count;
    globalData.perputaran_uang_per_metode[metode] =
      (globalData.perputaran_uang_per_metode[metode] || 0) + sumRp;

    if (unitId !== null && unitMap.has(unitId)) {
      const u = unitMap.get(unitId)!;
      u.total_transaksi_setor += count;
      u.total_rp += sumRp;
      u.transaksi_metode_bayar[metode] =
        (u.transaksi_metode_bayar[metode] || 0) + count;
      u.perputaran_uang_per_metode[metode] =
        (u.perputaran_uang_per_metode[metode] || 0) + sumRp;
    }
  }

  for (const row of tarikRes.rows) {
    const count = toNum(row.count_tarik);
    const sumTarik = toNum(row.sum_tarik);
    const unitId = row.bank_sampah_id;

    globalData.total_transaksi_tarik += count;
    globalData.total_penarikan_rp += sumTarik;

    if (unitId !== null && unitMap.has(unitId)) {
      const u = unitMap.get(unitId)!;
      u.total_transaksi_tarik += count;
      u.total_penarikan_rp += sumTarik;
    }
  }

  for (const row of detailRes.rows) {
    const berat = toNum(row.sum_berat);
    const unitId = row.bank_sampah_id;
    const tipe = row.tipe_setoran;
    const kat = row.kategori_utama;

    globalData.total_kg += berat;
    globalData.per_tipe[tipe] = (globalData.per_tipe[tipe] || 0) + berat;
    globalData.per_kategori[kat] =
      (globalData.per_kategori[kat] || 0) + berat;

    if (unitId !== null && unitMap.has(unitId)) {
      const u = unitMap.get(unitId)!;
      u.total_kg += berat;
      u.per_tipe[tipe] = (u.per_tipe[tipe] || 0) + berat;
      u.per_kategori[kat] = (u.per_kategori[kat] || 0) + berat;
    }
  }

  globalData.gender_breakdown = buildGenderBreakdown(
    globalGenderCounts,
    globalData.total_nasabah,
  );

  const per_unit = Array.from(unitMap.values()).map((u) => ({
    ...u,
    gender_breakdown: buildGenderBreakdown(
      unitGenderMap.get(u.unit_id) ?? {},
      u.total_nasabah,
    ),
  }));

  const trendMap = new Map<string, TrendItem>();

  for (const row of trendSetorRes.rows) {
    trendMap.set(row.periode, {
      periode: row.periode,
      total_kg: toNum(row.total_kg),
      total_rp: toNum(row.total_rp),
      total_setor: toNum(row.total_setor),
      total_tarik_rp: 0,
    });
  }

  for (const row of trendTarikRes.rows) {
    const existing = trendMap.get(row.periode);
    if (existing) {
      existing.total_tarik_rp = toNum(row.total_tarik_rp);
    } else {
      trendMap.set(row.periode, {
        periode: row.periode,
        total_kg: 0,
        total_rp: 0,
        total_setor: 0,
        total_tarik_rp: toNum(row.total_tarik_rp),
      });
    }
  }

  const trend = Array.from(trendMap.values()).sort((a, b) =>
    a.periode.localeCompare(b.periode),
  );

  return {
    global: { ...globalData, sampah_terkumpul: sampahTerkumpul },
    per_unit,
    trend,
  };
}