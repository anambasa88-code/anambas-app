import { db } from "@/db";
import { logAktivitas } from "@/db/schema";

export async function recordLog(
  userId: number,
  aksi: string,
  detail: string,
  payload?: unknown,
) {
  await db.insert(logAktivitas).values({
    user_id: userId,
    aksi,
    detail,
    payload_json: payload ?? null,
  });
}