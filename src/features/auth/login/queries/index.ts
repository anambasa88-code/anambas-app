import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';

export async function getUserByNickname(nickname: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.nickname, nickname))
    .limit(1);

  return user ?? null;
}