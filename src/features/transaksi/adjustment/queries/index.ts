import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { saldoAdjustment, users } from "@/db/schema";
import { AppError, ForbiddenError } from "@/lib/errors";
import type { AdjustmentListInput } from "../schema";

type Actor = { id_user: number; peran: string; bank_sampah_id: number | null };

export async function getAdjustmentsByUnit(input: AdjustmentListInput, actor: Actor) {
  let unitId: number | null;
  if (actor.peran === "ADMIN") {
    unitId = input.bank_sampah_id ?? null;
  } else if (actor.peran === "PETUGAS") {
    if (actor.bank_sampah_id == null) {
      throw new AppError(
        "Akses ditolak: Akun petugas Anda belum dikaitkan dengan Unit Bank Sampah mana pun",
        400,
        "NO_UNIT"
      );
    }
    unitId = actor.bank_sampah_id;
  } else {
    throw new ForbiddenError(
      "Akses ditolak: Anda tidak memiliki otoritas untuk melihat halaman log ini"
    );
  }

  const { page, limit, search } = input;
  const skip = (page - 1) * limit;

  const conds = [];
  if (unitId != null) conds.push(eq(saldoAdjustment.bank_sampah_id, unitId));
  if (search !== "") {
    const like = `%${search}%`;
    conds.push(
      sql`(${users.nama_lengkap} ilike ${like} or ${users.nickname} ilike ${like})`
    );
  }
  const where = conds.length ? and(...conds) : undefined;

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id_adjustment: saldoAdjustment.id_adjustment,
        nasabah_id: saldoAdjustment.nasabah_id,
        petugas_id: saldoAdjustment.petugas_id,
        bank_sampah_id: saldoAdjustment.bank_sampah_id,
        jenis_aksi: saldoAdjustment.jenis_aksi,
        nominal: saldoAdjustment.nominal,
        saldo_lama: saldoAdjustment.saldo_lama,
        saldo_baru: saldoAdjustment.saldo_baru,
        alasan_edit: saldoAdjustment.alasan_edit,
        waktu: saldoAdjustment.waktu,
        synced_at: saldoAdjustment.synced_at,
        is_offline_sync: saldoAdjustment.is_offline_sync,
        nasabah_nama_lengkap: users.nama_lengkap,
        nasabah_nickname: users.nickname,
      })
      .from(saldoAdjustment)
      .innerJoin(users, eq(users.id_user, saldoAdjustment.nasabah_id))
      .where(where)
      .orderBy(desc(saldoAdjustment.waktu))
      .limit(limit)
      .offset(skip),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(saldoAdjustment)
      .innerJoin(users, eq(users.id_user, saldoAdjustment.nasabah_id))
      .where(where),
  ]);

  const totalData = countRows[0]?.n ?? 0;

  const petugasIds = Array.from(new Set(rows.map((r) => r.petugas_id)));
  const petugasRows = petugasIds.length
    ? await db
        .select({ id_user: users.id_user, nama_lengkap: users.nama_lengkap })
        .from(users)
        .where(inArray(users.id_user, petugasIds))
    : [];
  const petugasMap = new Map(petugasRows.map((p) => [p.id_user, p]));

  const data = rows.map((r) => ({
    id_adjustment: r.id_adjustment,
    nasabah_id: r.nasabah_id,
    petugas_id: r.petugas_id,
    bank_sampah_id: r.bank_sampah_id,
    jenis_aksi: r.jenis_aksi,
    nominal: r.nominal,
    saldo_lama: r.saldo_lama,
    saldo_baru: r.saldo_baru,
    alasan_edit: r.alasan_edit,
    waktu: r.waktu,
    synced_at: r.synced_at,
    is_offline_sync: r.is_offline_sync,
    nasabah: {
      id_user: r.nasabah_id,
      nama_lengkap: r.nasabah_nama_lengkap,
      nickname: r.nasabah_nickname,
    },
    petugas: petugasMap.get(r.petugas_id) ?? null,
  }));

  return {
    data,
    pagination: {
      totalData,
      totalPages: Math.ceil(totalData / limit),
      currentPage: page,
      limit,
    },
  };
}
