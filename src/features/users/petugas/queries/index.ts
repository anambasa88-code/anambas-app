import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { users, unitBankSampah } from "@/db/schema";
import type { ListPetugasQuery } from "../schema";

export async function listPetugas(params: ListPetugasQuery) {
  const { search, page, limit, unitId } = params;
  const skip = (page - 1) * limit;

  const conditions = [
    eq(users.peran, "PETUGAS"),
    eq(users.is_active, true),
  ];
  if (unitId) conditions.push(eq(users.bank_sampah_id, unitId));

  if (search) {
    const term = `%${search}%`;
    conditions.push(
      or(ilike(users.nama_lengkap, term), ilike(users.nickname, term))!,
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
        nama_unit: unitBankSampah.nama_unit,
        created_at: users.created_at,
        is_blocked: users.is_blocked,
        wrong_pin_count: users.wrong_pin_count,
      })
      .from(users)
      .leftJoin(unitBankSampah, eq(users.bank_sampah_id, unitBankSampah.id_unit))
      .where(where)
      .orderBy(desc(users.created_at))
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