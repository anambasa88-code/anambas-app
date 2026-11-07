import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { saldoAdjustment, users } from "@/db/schema";

export async function getAdjustmentsByNasabah(nasabahId: number) {
  const rows = await db
    .select({
      id_adjustment: saldoAdjustment.id_adjustment,
      nasabah_id: saldoAdjustment.nasabah_id,
      petugas_id: saldoAdjustment.petugas_id,
      jenis_aksi: saldoAdjustment.jenis_aksi,
      nominal: saldoAdjustment.nominal,
      saldo_lama: saldoAdjustment.saldo_lama,
      saldo_baru: saldoAdjustment.saldo_baru,
      alasan_edit: saldoAdjustment.alasan_edit,
      waktu: saldoAdjustment.waktu,
      petugas_nama_lengkap: users.nama_lengkap,
    })
    .from(saldoAdjustment)
    .innerJoin(users, eq(users.id_user, saldoAdjustment.petugas_id))
    .where(eq(saldoAdjustment.nasabah_id, nasabahId))
    .orderBy(desc(saldoAdjustment.waktu));

  return rows.map((r) => ({
    id_adjustment: r.id_adjustment,
    nasabah_id: r.nasabah_id,
    petugas_id: r.petugas_id,
    jenis_aksi: r.jenis_aksi,
    nominal: r.nominal,
    saldo_lama: r.saldo_lama,
    saldo_baru: r.saldo_baru,
    alasan_edit: r.alasan_edit,
    waktu: r.waktu,
    petugas: { nama_lengkap: r.petugas_nama_lengkap },
  }));
}