import bcrypt from "bcryptjs";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { recordLog } from "@/features/platform/log/commands";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import type { CreateNasabahInput, UpdateNasabahInput } from "../schema";

const UNIT_PREFIXES: Record<number, string> = {
  1: "KBU", 2: "TLB", 3: "TLK", 4: "LGR", 5: "CND",
  6: "KMR", 7: "LDK", 8: "PSN", 9: "BYT", 13: "MTK", 14: "JMJ",
};
const ROLE_CODE = "N";

export async function createNasabah(
  input: CreateNasabahInput,
  actor: { id: number; role: string; unitId: number | null },
) {
  const { nama_lengkap, unit_id, nik, jenis_kelamin, alamat, desa } = input;

  // Security: petugas hanya boleh buat nasabah di unitnya sendiri
  if (actor.role === "PETUGAS" && unit_id !== actor.unitId) {
    throw new ForbiddenError("Petugas hanya boleh mendaftarkan nasabah di unitnya sendiri.");
  }
  if (!["ADMIN", "PETUGAS"].includes(actor.role)) {
    throw new ForbiddenError("Otoritas tidak sah.");
  }

  // Cek duplikasi NIK
  if (nik) {
    const dup = await db
      .select({ id: users.id_user })
      .from(users)
      .where(eq(users.nik, nik))
      .limit(1);
    if (dup.length) throw new AppError("NIK sudah terdaftar pada petugas atau nasabah lain.", 409);
  }

  // Generate nickname
  const unitPrefix = UNIT_PREFIXES[unit_id] || "USR";
  const last = await db
    .select({ nickname: users.nickname })
    .from(users)
    .where(and(eq(users.bank_sampah_id, unit_id), eq(users.peran, "NASABAH")))
    .orderBy(desc(users.id_user))
    .limit(1);

  let nextNumber = "0001";
  if (last[0]?.nickname) {
    const parsed = parseInt(last[0].nickname.split("-").pop() ?? "", 10);
    if (!isNaN(parsed)) nextNumber = (parsed + 1).toString().padStart(4, "0");
  }
  const nickname = `${unitPrefix}-${ROLE_CODE}-${nextNumber}`;

  // Default PIN
  const pinHash = await bcrypt.hash("123456", 10);

  const [created] = await db
    .insert(users)
    .values({
      nickname,
      nama_lengkap,
      peran: "NASABAH",
      jenis_kelamin,
      bank_sampah_id: unit_id,
      pin_hash: pinHash,
      nik,
      total_saldo: "0.00",
      must_change_pin: true,
      is_blocked: false,
      alamat,
      desa,
    })
    .returning();

  await recordLog(actor.id, "CREATE_USER", `Mendaftarkan user baru: ${nickname} (${nama_lengkap})`);
  return created;
}

export async function updateNasabah(
  id_user: number,
  input: UpdateNasabahInput,
  actor: { role: string; unitId: number | null },
) {
  if (!["ADMIN", "PETUGAS"].includes(actor.role)) {
    throw new ForbiddenError("Hanya Petugas atau Admin yang dapat mengubah data nasabah.");
  }

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id_user, id_user))
    .limit(1);

  if (!existing) throw new NotFoundError("Nasabah tidak ditemukan.");
  if (existing.peran !== "NASABAH") throw new AppError("User ini bukan nasabah.", 400);
  if (actor.role === "PETUGAS" && existing.bank_sampah_id !== actor.unitId) {
    throw new ForbiddenError("Anda tidak dapat mengedit nasabah dari unit bank sampah lain.");
  }

  if (input.nik) {
    const dup = await db
      .select({ id: users.id_user })
      .from(users)
      .where(and(eq(users.nik, input.nik), ne(users.id_user, id_user)))
      .limit(1);
    if (dup.length) throw new AppError("NIK sudah terdaftar pada nasabah atau petugas lain.", 409);
  }

  const [updated] = await db
    .update(users)
    .set({
      nama_lengkap: input.nama_lengkap ?? existing.nama_lengkap,
      alamat: input.alamat,
      desa: input.desa,
      nik: input.nik,
      jenis_kelamin: input.jenis_kelamin ?? existing.jenis_kelamin,
    })
    .where(eq(users.id_user, id_user))
    .returning();

  return updated;
}