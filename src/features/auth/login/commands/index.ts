import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { getUserByNickname } from '../queries';

const MAX_WRONG_PIN = 5;

export type VerifyLoginResult = {
  id_user: number;
  nickname: string;
  peran: 'ADMIN' | 'PETUGAS' | 'NASABAH';
  bank_sampah_id: number | null;
  must_change_pin: boolean;
};

export async function verifyLogin(
  nickname: string,
  inputPin: string
): Promise<VerifyLoginResult> {
  const user = await getUserByNickname(nickname);

  if (!user) throw new Error('User tidak ditemukan.');
  if (user.is_blocked)
    throw new Error('Akun Anda sedang diblokir. Silakan hubungi Petugas');

  const isPinMatch = await bcrypt.compare(inputPin, user.pin_hash);

  if (isPinMatch) {
    await db
      .update(users)
      .set({ wrong_pin_count: 0, last_wrong_pin_time: null })
      .where(eq(users.id_user, user.id_user));

    return {
      id_user: user.id_user,
      nickname: user.nickname,
      peran: user.peran,
      bank_sampah_id: user.bank_sampah_id,
      must_change_pin: user.must_change_pin,
    };
  }

  const newWrongCount = user.wrong_pin_count + 1;
  const shouldBlock = newWrongCount >= MAX_WRONG_PIN;

  await db
    .update(users)
    .set({
      wrong_pin_count: newWrongCount,
      last_wrong_pin_time: new Date(),
      is_blocked: shouldBlock,
    })
    .where(eq(users.id_user, user.id_user));

  if (shouldBlock)
    throw new Error('Akun Anda otomatis diblokir karena salah PIN 5 kali.');
  throw new Error(`PIN Salah! Sisa percobaan: ${MAX_WRONG_PIN - newWrongCount}x lagi.`);
}