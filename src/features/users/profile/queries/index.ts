import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, unitBankSampah } from "@/db/schema";

export async function getProfile(userId: number) {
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