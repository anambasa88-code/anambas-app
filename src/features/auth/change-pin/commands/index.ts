import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { getUserById } from '../queries';

export async function changePin(
  userId: number,
  oldPin: string,
  newPin: string
): Promise<void> {
  const user = await getUserById(userId);
  if (!user) throw new Error('User tidak ditemukan.');

  const isPinMatch = await bcrypt.compare(oldPin, user.pin_hash);
  if (!isPinMatch) throw new Error('PIN lama salah.');

  const isSameAsOld = await bcrypt.compare(newPin, user.pin_hash);
  if (isSameAsOld) throw new Error('PIN baru tidak boleh sama dengan PIN lama.');

  const hashedPin = await bcrypt.hash(newPin, 10);

  await db
    .update(users)
    .set({ pin_hash: hashedPin, must_change_pin: false })
    .where(eq(users.id_user, user.id_user));
}