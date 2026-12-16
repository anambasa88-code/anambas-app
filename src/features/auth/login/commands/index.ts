import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { logAktivitas, users } from "@/db/schema";
import { getUserByNickname } from "../queries";

const MAX_WRONG_PIN = 5;

export type VerifyLoginResult = {
  id_user: number;
  nickname: string;
  nama_lengkap: string;
  peran: "ADMIN" | "PETUGAS" | "NASABAH";
  bank_sampah_id: number | null;
  nama_unit: string | null;
  must_change_pin: boolean;
};

export async function verifyLogin(
  nickname: string,
  inputPin: string
): Promise<VerifyLoginResult> {
  const user = await getUserByNickname(nickname);

  if (!user) {
    throw new Error("User tidak ditemukan.");
  }
  if (!user.is_active) {
    throw new Error("Akun Anda sudah dinonaktifkan. Silakan hubungi Admin.");
  }
  if (user.is_blocked) {
    throw new Error("Akun Anda sedang diblokir. Silakan hubungi Petugas.");
  }

  const isPinMatch = await bcrypt.compare(inputPin, user.pin_hash);

  if (isPinMatch) {
    await db.transaction(async (tx) => {
      if (user.wrong_pin_count > 0) {
        await tx
          .update(users)
          .set({ wrong_pin_count: 0, last_wrong_pin_time: null })
          .where(eq(users.id_user, user.id_user));
      }

      await tx.insert(logAktivitas).values({
        user_id: user.id_user,
        aksi: "LOGIN_BERHASIL",
        detail: `${user.nickname} (${user.peran}) berhasil masuk ke sistem.`,
        payload_json: JSON.stringify({
          nickname: user.nickname,
          peran: user.peran,
          bank_sampah_id: user.bank_sampah_id,
        }),
      });
    });

    return {
      id_user: user.id_user,
      nickname: user.nickname,
      nama_lengkap: user.nama_lengkap,
      peran: user.peran,
      bank_sampah_id: user.bank_sampah_id,
      nama_unit: user.nama_unit ?? null,
      must_change_pin: user.must_change_pin,
    };
  }

  const newWrongCount = user.wrong_pin_count + 1;
  const shouldBlock = newWrongCount >= MAX_WRONG_PIN;

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        wrong_pin_count: newWrongCount,
        last_wrong_pin_time: new Date(),
        is_blocked: shouldBlock,
      })
      .where(eq(users.id_user, user.id_user));

    if (shouldBlock) {
      await tx.insert(logAktivitas).values({
        user_id: user.id_user,
        aksi: "AKUN_TERBLOKIR_PIN",
        detail: `Akun ${user.nickname} otomatis terblokir setelah ${MAX_WRONG_PIN}x salah PIN.`,
        payload_json: JSON.stringify({
          nickname: user.nickname,
          wrong_pin_count: newWrongCount,
        }),
      });
    }
  });

  if (shouldBlock) {
    throw new Error("Akun Anda otomatis diblokir karena salah PIN 5 kali.");
  }

  throw new Error(
    `PIN Salah! Sisa percobaan: ${MAX_WRONG_PIN - newWrongCount}x lagi.`
  );
}
