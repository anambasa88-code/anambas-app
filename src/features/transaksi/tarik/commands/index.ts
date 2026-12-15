import { db } from "@/db";
import { users, transaksiTarik } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { recordLog } from "@/features/platform/log/commands";
import type {
  CreatePenarikanInput,
  CancelPenarikanInput,
} from "../schema";

const OFFLINE_THRESHOLD_MS = 2 * 60 * 1000;

function genIdTarik() {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const r = crypto.randomUUID().replace(/-/g, "").slice(0, 7).toUpperCase();
  return `TRK-${d}-${r}`;
}

export async function createPenarikan(
  input: CreatePenarikanInput,
  actor: { id_user: number; peran: string; bank_sampah_id: number | null },
) {
  const { nasabah_id, jumlah_tarik, catatan_tarik } = input;
  const clientTxId = input.client_tx_id ?? crypto.randomUUID();
  const serverNow = new Date();
  const waktuTx = input.waktu ? new Date(input.waktu) : serverNow;
  const isOfflineSync =
    Boolean(input.waktu) &&
    serverNow.getTime() - waktuTx.getTime() > OFFLINE_THRESHOLD_MS;

  // 1. Fast-path idempotency check
  const [existing] = await db
    .select()
    .from(transaksiTarik)
    .where(eq(transaksiTarik.client_tx_id, clientTxId))
    .limit(1);

  if (existing) {
    return { is_duplicate: true, data: existing };
  }

  // 2. Validasi nasabah di luar transaksi
  const [nasabah] = await db
    .select({
      is_blocked: users.is_blocked,
      peran: users.peran,
      bank_sampah_id: users.bank_sampah_id,
    })
    .from(users)
    .where(eq(users.id_user, nasabah_id))
    .limit(1);

  if (!nasabah || nasabah.peran !== "NASABAH")
    throw new AppError("Nasabah tidak valid.", 400, "NASABAH_INVALID");
  if (nasabah.is_blocked)
    throw new AppError("Nasabah sedang diblokir.", 403, "NASABAH_BLOCKED");
  if (
    actor.peran === "PETUGAS" &&
    nasabah.bank_sampah_id !== actor.bank_sampah_id
  )
    throw new ForbiddenError(
      "Petugas hanya boleh tarik saldo nasabah di unit sendiri.",
    );

  const id_tarik = genIdTarik();

  // 3. Transaksi DB idempoten
  const txResult = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ total_saldo: users.total_saldo })
      .from(users)
      .where(eq(users.id_user, nasabah_id))
      .for("update");

    if (!row) throw new NotFoundError("Nasabah tidak ditemukan");

    const saldoSaatIni = Number(row.total_saldo);
    if (saldoSaatIni < jumlah_tarik)
      throw new AppError(
        `Saldo tidak mencukupi! Saat ini: Rp${saldoSaatIni.toLocaleString("id-ID")}`,
        400,
        "SALDO_KURANG",
      );

    const inserted = await tx
      .insert(transaksiTarik)
      .values({
        id_tarik,
        client_tx_id: clientTxId,
        nasabah_id,
        petugas_id: actor.id_user,
        jumlah_tarik: String(jumlah_tarik),
        status: "SUKSES",
        catatan_tarik: catatan_tarik ?? "",
        waktu: waktuTx,
        synced_at: serverNow,
        is_offline_sync: isOfflineSync,
      })
      .onConflictDoNothing({ target: transaksiTarik.client_tx_id })
      .returning();

    if (inserted.length === 0) {
      const [conflictRow] = await tx
        .select()
        .from(transaksiTarik)
        .where(eq(transaksiTarik.client_tx_id, clientTxId))
        .limit(1);

      return { is_duplicate: true, data: conflictRow };
    }

    await tx
      .update(users)
      .set({
        total_saldo: sql`${users.total_saldo} - ${String(jumlah_tarik)}`,
      })
      .where(eq(users.id_user, nasabah_id));

    return { is_duplicate: false, data: inserted[0] };
  });

  // 4. Log SETELAH commit (hanya untuk transaksi baru)
  if (!txResult.is_duplicate) {
    await recordLog(
      actor.id_user,
      "TARIK_SALDO",
      `Tarik Rp${jumlah_tarik} oleh nasabah ${nasabah_id}, catatan: ${catatan_tarik || "tidak ada"}${isOfflineSync ? " [OFFLINE SYNC]" : ""}`,
      {
        id_tarik: txResult.data.id_tarik,
        client_tx_id: clientTxId,
        is_offline_sync: isOfflineSync,
      },
    );
  }

  return txResult;
}

export async function cancelPenarikan(
  input: CancelPenarikanInput,
  actor: { id_user: number; peran: string; bank_sampah_id: number | null },
) {
  const { id_tarik, alasan_batal } = input;

  const [trx] = await db
    .select({
      id_tarik: transaksiTarik.id_tarik,
      nasabah_id: transaksiTarik.nasabah_id,
      jumlah_tarik: transaksiTarik.jumlah_tarik,
      status: transaksiTarik.status,
      waktu: transaksiTarik.waktu,
      nasabah_bank_sampah_id: users.bank_sampah_id,
    })
    .from(transaksiTarik)
    .innerJoin(users, eq(users.id_user, transaksiTarik.nasabah_id))
    .where(eq(transaksiTarik.id_tarik, id_tarik))
    .limit(1);

  if (!trx)
    throw new NotFoundError("Transaksi penarikan tidak ditemukan");
  if (trx.status === "DIBATALKAN")
    throw new AppError(
      "Transaksi ini sudah pernah dibatalkan sebelumnya",
      409,
      "ALREADY_CANCELLED",
    );
  if (
    actor.peran === "PETUGAS" &&
    trx.nasabah_bank_sampah_id !== actor.bank_sampah_id
  )
    throw new ForbiddenError(
      "Akses ditolak: Anda tidak bisa membatalkan transaksi dari Unit Bank Sampah lain",
    );

  const selisihJam =
    (Date.now() - new Date(trx.waktu).getTime()) / (1000 * 60 * 60);
  if (selisihJam > 24)
    throw new AppError(
      "Batas waktu pembatalan tarik dana (24 jam) sudah habis",
      400,
      "CANCEL_EXPIRED",
    );

  const updated = await db.transaction(async (tx) => {
    const [locked] = await tx
      .select({ status: transaksiTarik.status })
      .from(transaksiTarik)
      .where(eq(transaksiTarik.id_tarik, id_tarik))
      .for("update");

    if (!locked)
      throw new NotFoundError("Transaksi penarikan tidak ditemukan");
    if (locked.status === "DIBATALKAN")
      throw new AppError(
        "Transaksi ini sudah pernah dibatalkan sebelumnya",
        409,
        "ALREADY_CANCELLED",
      );

    const [updatedRow] = await tx
      .update(transaksiTarik)
      .set({ status: "DIBATALKAN", alasan_batal })
      .where(eq(transaksiTarik.id_tarik, id_tarik))
      .returning();

    await tx
      .update(users)
      .set({
        total_saldo: sql`${users.total_saldo} + ${trx.jumlah_tarik}`,
      })
      .where(eq(users.id_user, trx.nasabah_id));

    return updatedRow;
  });

  await recordLog(
    actor.id_user,
    "CANCEL_TRANSAKSI_TARIK",
    `Petugas membatalkan penarikan ${id_tarik}. Alasan: ${alasan_batal}. Saldo nasabah dikembalikan sebesar ${trx.jumlah_tarik}`,
    { id_tarik },
  );

  return updated;
}
