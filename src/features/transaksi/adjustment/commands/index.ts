import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, saldoAdjustment } from "@/db/schema";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { recordLog } from "@/features/platform/log/commands";
import type { CreateAdjustmentInput } from "../schema";

const OFFLINE_THRESHOLD_MS = 2 * 60 * 1000;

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

  const clientTxId = input.client_tx_id ?? crypto.randomUUID();
  const serverNow = new Date();
  const waktuTx = input.waktu ? new Date(input.waktu) : serverNow;
  const isOfflineSync =
    Boolean(input.waktu) &&
    serverNow.getTime() - waktuTx.getTime() > OFFLINE_THRESHOLD_MS;

  // 1. Fast-path idempotency check
  const [existingAdj] = await db
    .select()
    .from(saldoAdjustment)
    .where(eq(saldoAdjustment.client_tx_id, clientTxId))
    .limit(1);

  if (existingAdj) {
    const [nasabahRow] = await db
      .select()
      .from(users)
      .where(eq(users.id_user, input.nasabah_id))
      .limit(1);

    return { is_duplicate: true, data: nasabahRow ?? existingAdj };
  }

  // 2. Transaksi DB idempoten
  const txResult = await db.transaction(async (tx) => {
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

    const inserted = await tx
      .insert(saldoAdjustment)
      .values({
        client_tx_id: clientTxId,
        nasabah_id: input.nasabah_id,
        petugas_id: actor.id,
        bank_sampah_id: actor.unitId!,
        jenis_aksi: input.jenis_aksi,
        nominal: input.nominal.toFixed(2),
        saldo_lama: saldoLama.toFixed(2),
        saldo_baru: saldoBaru.toFixed(2),
        alasan_edit: input.alasan,
        waktu: waktuTx,
        synced_at: serverNow,
        is_offline_sync: isOfflineSync,
      })
      .onConflictDoNothing({ target: saldoAdjustment.client_tx_id })
      .returning();

    if (inserted.length === 0) {
      return { is_duplicate: true, data: nasabah };
    }

    const [updated] = await tx
      .update(users)
      .set({ total_saldo: saldoBaru.toFixed(2) })
      .where(eq(users.id_user, input.nasabah_id))
      .returning();

    return { is_duplicate: false, data: updated };
  });

  if (!txResult.is_duplicate) {
    await recordLog(
      actor.id,
      "ADJUSTMENT_SALDO",
      `Adjustment ${input.jenis_aksi} Rp${input.nominal} untuk nasabah ${input.nasabah_id}. Alasan: ${input.alasan}${isOfflineSync ? " [OFFLINE SYNC]" : ""}`,
      {
        nasabah_id: input.nasabah_id,
        client_tx_id: clientTxId,
        is_offline_sync: isOfflineSync,
      },
    );
  }

  return txResult;
}
