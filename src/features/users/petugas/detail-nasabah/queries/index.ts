import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import {
  getNasabahHistory,
  type RiwayatResult,
} from "@/features/users/nasabah/riwayat/queries";
import type { RiwayatQueryInput } from "@/features/users/nasabah/riwayat/schema";
import { toNum } from "@/features/users/shared/dashboard/helpers";

export type DetailNasabahResult = {
  nasabah: {
    id_user: number;
    nama_lengkap: string;
    nickname: string;
    total_saldo: string;
    nik: string | null;
    desa: string | null;
    alamat: string | null;
    jenis_kelamin: string;
  };
  summary: {
    totalSetorCount: number;
    totalTarikCount: number;
    totalNilaiSetor: number;
    totalNilaiTarik: number;
    totalBeratSampah: number;
    beratPerKategori: Record<string, number>;
  };
  data: RiwayatResult["data"];
  pagination: RiwayatResult["pagination"];
};

export async function getDetailNasabah(
  nasabahId: number,
  petugasUnitId: number | null,
  riwayatInput: RiwayatQueryInput,
): Promise<DetailNasabahResult> {
  const [nasabah] = await db
    .select({
      id_user: users.id_user,
      nama_lengkap: users.nama_lengkap,
      nickname: users.nickname,
      total_saldo: users.total_saldo,
      nik: users.nik,
      desa: users.desa,
      alamat: users.alamat,
      jenis_kelamin: users.jenis_kelamin,
      bank_sampah_id: users.bank_sampah_id,
      peran: users.peran,
    })
    .from(users)
    .where(eq(users.id_user, nasabahId))
    .limit(1);

  if (!nasabah || nasabah.peran !== "NASABAH") {
    throw new AppError("Nasabah tidak ditemukan", 404, "NASABAH_NOT_FOUND");
  }
  if (nasabah.bank_sampah_id !== petugasUnitId) {
    throw new AppError("Nasabah bukan dari unit Anda", 403, "BUKAN_UNIT_ANDA");
  }

  const [summaryRes, kategoriRes] = await Promise.all([
    db.execute<{
      total_setor_count: number;
      total_tarik_count: number;
      total_nilai_setor: string;
      total_nilai_tarik: string;
      total_berat_sampah: string;
    }>(sql`
      SELECT
        (SELECT COUNT(*) FROM transaksi_setor
          WHERE nasabah_id = ${nasabahId} AND is_cancelled = false)::int AS total_setor_count,
        (SELECT COUNT(*) FROM transaksi_tarik
          WHERE nasabah_id = ${nasabahId} AND status != 'DIBATALKAN')::int AS total_tarik_count,
        (SELECT COALESCE(SUM(total_rp), 0) FROM transaksi_setor
          WHERE nasabah_id = ${nasabahId} AND is_cancelled = false
            AND metode_bayar = 'TABUNG') AS total_nilai_setor,
        (SELECT COALESCE(SUM(jumlah_tarik), 0) FROM transaksi_tarik
          WHERE nasabah_id = ${nasabahId} AND status != 'DIBATALKAN') AS total_nilai_tarik,
        (SELECT COALESCE(SUM(ds.berat), 0)
          FROM detail_setor ds
          JOIN transaksi_setor ts ON ds.setor_id = ts.id_setor
          WHERE ts.nasabah_id = ${nasabahId} AND ts.is_cancelled = false) AS total_berat_sampah
    `),
    db.execute<{ kategori_utama: string; total: string }>(sql`
      SELECT ms.kategori_utama, COALESCE(SUM(ds.berat), 0) AS total
      FROM detail_setor ds
      JOIN transaksi_setor ts ON ds.setor_id = ts.id_setor
      JOIN master_sampah ms ON ds.barang_id = ms.id_barang
      WHERE ts.nasabah_id = ${nasabahId} AND ts.is_cancelled = false
      GROUP BY ms.kategori_utama
    `),
  ]);

  const s = summaryRes.rows[0];
  const beratPerKategori: Record<string, number> = {};
  for (const row of kategoriRes.rows) {
    beratPerKategori[row.kategori_utama] =
      (beratPerKategori[row.kategori_utama] || 0) + toNum(row.total);
  }

  const riwayat = await getNasabahHistory(nasabahId, riwayatInput);

  return {
    nasabah: {
      id_user: nasabah.id_user,
      nama_lengkap: nasabah.nama_lengkap,
      nickname: nasabah.nickname,
      total_saldo: nasabah.total_saldo,
      nik: nasabah.nik,
      desa: nasabah.desa,
      alamat: nasabah.alamat,
      jenis_kelamin: nasabah.jenis_kelamin,
    },
    summary: {
      totalSetorCount: toNum(s?.total_setor_count),
      totalTarikCount: toNum(s?.total_tarik_count),
      totalNilaiSetor: toNum(s?.total_nilai_setor),
      totalNilaiTarik: toNum(s?.total_nilai_tarik),
      totalBeratSampah: toNum(s?.total_berat_sampah),
      beratPerKategori,
    },
    data: riwayat.data,
    pagination: riwayat.pagination,
  };
}