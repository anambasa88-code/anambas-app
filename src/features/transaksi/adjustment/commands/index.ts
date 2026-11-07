import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, saldoAdjustment } from "@/db/schema";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import type { CreateAdjustmentInput } from "../schema";

type Actor = {
  id: number;
  role: string;
  unitId: number | null;
};

export async function updateSaldoManual(
  input: CreateAdjustmentInput,
  actor: Actor,
) {
  if (actor.role !== "PETUGAS") {
    throw new ForbiddenError(
      "Akses ditolak. Hanya Petugas yang dapat mengedit saldo secara manual",
    );
  }

  return await db.transaction(async (tx) => {
    // Lock baris nasabah untuk hindari race condition
    const [nasabah] = await tx
      .select()
      .from(users)
      .where(eq(users.id_user, input.nasabah_id))
      .for("update");

    if (!nasabah) throw new NotFoundError("Nasabah tidak ditemukan");

    if (nasabah.bank_sampah_id !== actor.unitId) {
      throw new ForbiddenError(
        "Akses ditolak: Anda tidak bisa mengubah saldo nasabah dari Unit Bank Sampah lain",
      );
    }

    const saldoLama = Number(nasabah.total_saldo);
    const saldoBaru =
      input.jenis_aksi === "TAMBAH"
        ? saldoLama + input.nominal
        : saldoLama - input.nominal;

    if (saldoBaru < 0) {
      throw new AppError("Saldo tidak boleh menjadi minus", 400);
    }

    const [updated] = await tx
      .update(users)
      .set({ total_saldo: saldoBaru.toFixed(2) })
      .where(eq(users.id_user, input.nasabah_id))
      .returning();

    await tx.insert(saldoAdjustment).values({
      nasabah_id: input.nasabah_id,
      petugas_id: actor.id,
      bank_sampah_id: actor.unitId!,
      jenis_aksi: input.jenis_aksi,
      nominal: input.nominal.toFixed(2),
      saldo_lama: saldoLama.toFixed(2),
      saldo_baru: saldoBaru.toFixed(2),
      alasan_edit: input.alasan,
    });

    return updated;
  });
}