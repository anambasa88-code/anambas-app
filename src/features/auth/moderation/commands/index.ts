import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { recordLog } from "@/features/platform/log/commands";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { ModerationTargetInput } from "../schema";

type Actor = {
  id: number;
  role: string;
  unitId: number | null;
};

export async function unblockUser(input: ModerationTargetInput, actor: Actor) {
  if (!["ADMIN", "PETUGAS"].includes(actor.role)) {
    throw new ForbiddenError(
      "Anda tidak memiliki otoritas untuk melakukan aksi ini.",
    );
  }

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id_user, input.targetUserId))
    .limit(1);

  if (!target) throw new NotFoundError("User tidak ditemukan.");

  if (actor.role === "PETUGAS") {
    if (target.bank_sampah_id !== actor.unitId) {
      throw new ForbiddenError(
        "Anda tidak dapat mengelola user dari unit bank sampah lain.",
      );
    }
    if (target.peran !== "NASABAH") {
      throw new ForbiddenError(
        "Petugas hanya memiliki akses untuk membuka blokir Nasabah.",
      );
    }
  }

  const [updated] = await db
    .update(users)
    .set({ is_blocked: false, wrong_pin_count: 0, last_wrong_pin_time: null })
    .where(eq(users.id_user, target.id_user))
    .returning();

  await recordLog(
    actor.id,
    "UNBLOCK_USER",
    `Membuka blokir user: ${target.nickname}`,
  );
  return updated;
}

export async function resetPinHierarki(
  input: ModerationTargetInput,
  actor: Actor,
) {
  if (!["ADMIN", "PETUGAS"].includes(actor.role)) {
    throw new ForbiddenError(
      "Anda tidak memiliki otoritas untuk melakukan aksi ini.",
    );
  }

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id_user, input.targetUserId))
    .limit(1);

  if (!target) throw new NotFoundError("User tidak ditemukan.");

  if (actor.role === "PETUGAS") {
    if (target.bank_sampah_id !== actor.unitId) {
      throw new ForbiddenError(
        "Anda tidak dapat mengelola user dari unit bank sampah lain.",
      );
    }
    if (target.peran !== "NASABAH") {
      throw new ForbiddenError("Petugas hanya boleh mereset PIN Nasabah.");
    }
  }

  const defaultPin = target.peran === "NASABAH" ? "123456" : "654321";
  const pinHash = await bcrypt.hash(defaultPin, 10);

  const [updated] = await db
    .update(users)
    .set({
      pin_hash: pinHash,
      must_change_pin: true,
      is_blocked: false,
      wrong_pin_count: 0,
      last_wrong_pin_time: null,
    })
    .where(eq(users.id_user, target.id_user))
    .returning();

  await recordLog(actor.id, "RESET_PIN", `Reset PIN ke default untuk user: ${target.nickname}`);
  return updated;
}