import { eq } from "drizzle-orm";
import { db } from "@/db";
import { unitBankSampah, users } from "@/db/schema";

export async function getUserByNickname(nickname: string) {
  const [record] = await db
    .select({
      id_user: users.id_user,
      nickname: users.nickname,
      nama_lengkap: users.nama_lengkap,
      peran: users.peran,
      bank_sampah_id: users.bank_sampah_id,
      nama_unit: unitBankSampah.nama_unit,
      pin_hash: users.pin_hash,
      wrong_pin_count: users.wrong_pin_count,
      is_blocked: users.is_blocked,
      is_active: users.is_active,
      must_change_pin: users.must_change_pin,
    })
    .from(users)
    .leftJoin(
      unitBankSampah,
      eq(users.bank_sampah_id, unitBankSampah.id_unit)
    )
    .where(eq(users.nickname, nickname))
    .limit(1);

  return record ?? null;
}
