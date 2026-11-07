import { and, asc, eq, ilike, or, sql, count } from "drizzle-orm";
import { db } from "@/db";
import { users, unitBankSampah } from "@/db/schema";
import type { ListNasabahQuery } from "../schema";

export async function listNasabah(params: ListNasabahQuery) {
  const { unitId, search, page, limit } = params;
  const skip = (page - 1) * limit;

  const conditions = [
    eq(users.bank_sampah_id, unitId),
    eq(users.peran, "NASABAH"),
    eq(users.is_active, true),
  ];

  if (search) {
    const term = `%${search}%`;
    conditions.push(
      or(
        ilike(users.nama_lengkap, term),
        ilike(users.nickname, term),
        ilike(users.nik, term),
      )!,
    );
  }

  const where = and(...conditions);

  const [data, totalRow] = await Promise.all([
    db
      .select({
        id_user: users.id_user,
        nickname: users.nickname,
        nama_lengkap: users.nama_lengkap,
        nik: users.nik,
        jenis_kelamin: users.jenis_kelamin,
        desa: users.desa,
        alamat: users.alamat,
        total_saldo: users.total_saldo,
        is_blocked: users.is_blocked,
        created_at: users.created_at,
      })
      .from(users)
      .where(where)
      .orderBy(asc(users.nama_lengkap))
      .limit(limit)
      .offset(skip),
    db.select({ total: count() }).from(users).where(where),
  ]);

  const total = Number(totalRow[0]?.total ?? 0);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getNasabahProfile(userId: number) {
  const rows = await db
    .select({
      nickname: users.nickname,
      nama_lengkap: users.nama_lengkap,
      peran: users.peran,
      total_saldo: users.total_saldo,
      nama_unit: unitBankSampah.nama_unit,
    })
    .from(users)
    .leftJoin(unitBankSampah, eq(users.bank_sampah_id, unitBankSampah.id_unit))
    .where(eq(users.id_user, userId))
    .limit(1);

  return rows[0] ?? null;
}