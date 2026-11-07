import bcrypt from "bcryptjs";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { recordLog } from "@/features/platform/log/commands";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import type { CreatePetugasInput, UpdatePetugasInput } from "../schema";

const UNIT_PREFIXES: Record<number, string> = {
  1: "KBU", 2: "TLB", 3: "TLK", 4: "LGR", 5: "CND",
  6: "KMR", 7: "LDK", 8: "PSN", 9: "BYT", 13: "MTK", 14: "JMJ",
};
const ROLE_CODE = "P";

export async function createPetugas(
  input: CreatePetugasInput,
  actor: { id: number; role: string },
) {
  const { nama_lengkap, unit_id, jenis_kelamin, nik } = input;

  if (actor.role !== "ADMIN") {
    throw new ForbiddenError("Hanya Admin yang dapat menambahkan petugas.");
  }

  if (nik) {
    const dup = await db
      .select({ id: users.id_user })
      .from(users)
      .where(eq(users.nik, nik))
      .limit(1);
    if (dup.length) {
      throw new AppError("NIK sudah terdaftar pada petugas atau nasabah lain.", 409);
    }
  }

  const unitPrefix = UNIT_PREFIXES[unit_id] || "USR";
  const last = await db
    .select({ nickname: users.nickname })
    .from(users)
    .where(and(eq(users.bank_sampah_id, unit_id), eq(users.peran, "PETUGAS")))
    .orderBy(desc(users.id_user))
    .limit(1);

  let nextNumber = "0001";
  if (last[0]?.nickname) {
    const parsed = parseInt(last[0].nickname.split("-").pop() ?? "", 10);
    if (!isNaN(parsed)) nextNumber = (parsed + 1).toString().padStart(4, "0");
  }
  const nickname = `${unitPrefix}-${ROLE_CODE}-${nextNumber}`;

  const pinHash = await bcrypt.hash("654321", 10);

  const [created] = await db
    .insert(users)
    .values({
      nickname,
      nama_lengkap,
      peran: "PETUGAS",
      jenis_kelamin,
      bank_sampah_id: unit_id,
      pin_hash: pinHash,
      nik,
      total_saldo: "0.00",
      must_change_pin: true,
      is_blocked: false,
      is_active: true,
    })
    .returning();

  await recordLog(
    actor.id,
    "CREATE_PETUGAS",
    `Mendaftarkan petugas baru: ${nickname} (${nama_lengkap})`,
  );
  return created;
}

export async function updatePetugas(
  id_user: number,
  input: UpdatePetugasInput,
  actor: { id: number; role: string },
) {
  if (actor.role !== "ADMIN") {
    throw new ForbiddenError("Hanya Admin yang dapat mengubah data petugas.");
  }

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id_user, id_user))
    .limit(1);

  if (!existing) throw new NotFoundError("Petugas tidak ditemukan.");
  if (existing.peran !== "PETUGAS") {
    throw new AppError("User ini bukan petugas.", 400);
  }

  if (input.nik) {
    const dup = await db
      .select({ id: users.id_user })
      .from(users)
      .where(and(eq(users.nik, input.nik), ne(users.id_user, id_user)))
      .limit(1);
    if (dup.length) {
      throw new AppError("NIK sudah terdaftar pada petugas atau nasabah lain.", 409);
    }
  }

  const [updated] = await db
    .update(users)
    .set({
      nama_lengkap: input.nama_lengkap ?? existing.nama_lengkap,
      jenis_kelamin: input.jenis_kelamin ?? existing.jenis_kelamin,
      nik: input.nik,
    })
    .where(eq(users.id_user, id_user))
    .returning();

  await recordLog(
    actor.id,
    "UPDATE_PETUGAS",
    `Mengubah data petugas: ${existing.nickname}`,
  );
  return updated;
}