import { db } from "@/db";
import { users, transaksiSetor, detailSetor } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { recordLog } from "@/features/platform/log/commands";
import { TIPE_SETORAN_VALUES } from "@/db/enums";
import type { CreateSetoranInput, CancelSetoranInput } from "../schema";
import { getBarangByIds, resolveHargaFinal } from "../queries";

type TipeSetoran = (typeof TIPE_SETORAN_VALUES)[number];

const OFFLINE_THRESHOLD_MS = 2 * 60 * 1000;

function genId(prefix: string) {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const r = crypto.randomUUID().replace(/-/g, "").slice(0, 7).toUpperCase();
  return `${prefix}-${d}-${r}`;
}

export async function createSetoranBulk(
  input: CreateSetoranInput,
  actor: { id_user: number; peran: string; bank_sampah_id: number | null },
) {
  const { nasabah_id, items, metode_bayar, catatan_petugas } = input;
  const clientTxId = input.client_tx_id ?? crypto.randomUUID();
  const serverNow = new Date();
  const waktuTx = input.waktu ? new Date(input.waktu) : serverNow;
  const isOfflineSync =
    Boolean(input.waktu) &&
    serverNow.getTime() - waktuTx.getTime() > OFFLINE_THRESHOLD_MS;

  // 1. Fast-path idempotency check
  const [existing] = await db
    .select()
    .from(transaksiSetor)
    .where(eq(transaksiSetor.client_tx_id, clientTxId))
    .limit(1);

  if (existing) {
    return {
      is_duplicate: true,
      data: {
        id_setor: existing.id_setor,
        total_rp: Number(existing.total_rp),
        transaksi: existing,
      },
    };
  }

  // 2. Validasi nasabah
  const [nasabah] = await db
    .select({
      bank_sampah_id: users.bank_sampah_id,
      peran: users.peran,
      is_blocked: users.is_blocked,
    })
    .from(users)
    .where(eq(users.id_user, nasabah_id))
    .limit(1);

  if (!nasabah || nasabah.peran !== "NASABAH")
    throw new AppError("Nasabah tidak valid", 400, "NASABAH_INVALID");
  if (nasabah.is_blocked)
    throw new AppError("Nasabah sedang diblokir", 403, "NASABAH_BLOCKED");
  if (
    actor.peran === "PETUGAS" &&
    nasabah.bank_sampah_id !== actor.bank_sampah_id
  )
    throw new ForbiddenError("Akses ditolak: Nasabah di luar unit kerja Anda");

  // 3. Batch barang beserta harga lokal unit petugas, hitung total
  const uniqueIds = Array.from(new Set(items.map((i) => i.barang_id)));
  const barangRows = await getBarangByIds(uniqueIds, actor.bank_sampah_id);
  const barangMap = new Map(barangRows.map((b) => [b.id_barang, b]));

  type DetailRow = {
    barang_id: number;
    nama_barang_snapshot: string;
    berat: string;
    harga_deal: string;
    total_rp: string;
    tipe_setoran: TipeSetoran;
  };
  const detailRows: DetailRow[] = [];
  let grandTotal = 0;

  for (const item of items) {
    const barang = barangMap.get(item.barang_id);
    if (!barang)
      throw new AppError(
        `Barang ID ${item.barang_id} tidak ditemukan`,
        404,
        "BARANG_NOT_FOUND",
      );

    const hargaFinal = resolveHargaFinal(item, barang);
    const totalItem = hargaFinal * item.berat;
    grandTotal += totalItem;

    detailRows.push({
      barang_id: barang.id_barang,
      nama_barang_snapshot: barang.nama_barang,
      berat: String(item.berat),
      harga_deal: String(hargaFinal),
      total_rp: String(totalItem),
      tipe_setoran: item.tipe_setoran,
    });
  }

  // 4. Transaksi DB idempoten
  const txResult = await db.transaction(async (tx) => {
    const id_setor = genId("STR");

    const inserted = await tx
      .insert(transaksiSetor)
      .values({
        id_setor,
        client_tx_id: clientTxId,
        nasabah_id,
        petugas_id: actor.id_user,
        tipe_setoran: items[0].tipe_setoran,
        metode_bayar,
        total_rp: String(grandTotal),
        catatan_petugas: catatan_petugas ?? "",
        waktu: waktuTx,
        synced_at: serverNow,
        is_offline_sync: isOfflineSync,
      })
      .onConflictDoNothing({ target: transaksiSetor.client_tx_id })
      .returning();

    if (inserted.length === 0) {
      const [conflictRow] = await tx
        .select()
        .from(transaksiSetor)
        .where(eq(transaksiSetor.client_tx_id, clientTxId))
        .limit(1);

      return {
        is_duplicate: true,
        data: {
          id_setor: conflictRow.id_setor,
          total_rp: Number(conflictRow.total_rp),
          transaksi: conflictRow,
        },
      };
    }

    const header = inserted[0];

    await tx.insert(detailSetor).values(
      detailRows.map((d) => ({
        setor_id: id_setor,
        barang_id: d.barang_id,
        nama_barang_snapshot: d.nama_barang_snapshot,
        berat: d.berat,
        harga_deal: d.harga_deal,
        total_rp: d.total_rp,
        tipe_setoran: d.tipe_setoran,
      })),
    );

    if (metode_bayar === "TABUNG" && grandTotal > 0) {
      await tx
        .update(users)
        .set({
          total_saldo: sql`${users.total_saldo} + ${String(grandTotal)}`,
        })
        .where(eq(users.id_user, nasabah_id));
    }

    return {
      is_duplicate: false,
      data: { id_setor, total_rp: grandTotal, transaksi: header },
    };
  });

  // 5. Log setelah commit (hanya untuk transaksi baru)
  if (!txResult.is_duplicate) {
    await recordLog(
      actor.id_user,
      "SETOR_SAMPAH_BULK",
      `Setoran ${items.length} item oleh nasabah ${nasabah_id}, Total: Rp${txResult.data.total_rp}${isOfflineSync ? " [OFFLINE SYNC]" : ""}`,
      {
        id_setor: txResult.data.id_setor,
        client_tx_id: clientTxId,
        items_count: items.length,
        is_offline_sync: isOfflineSync,
      },
    );
  }

  return txResult;
}

export async function cancelSetoran(
  input: CancelSetoranInput,
  actor: { id_user: number; peran: string; bank_sampah_id: number | null },
) {
  const { id_setor, alasan_batal } = input;

  const [trx] = await db
    .select({
      id_setor: transaksiSetor.id_setor,
      nasabah_id: transaksiSetor.nasabah_id,
      total_rp: transaksiSetor.total_rp,
      metode_bayar: transaksiSetor.metode_bayar,
      is_cancelled: transaksiSetor.is_cancelled,
      waktu: transaksiSetor.waktu,
      nasabah_bank_sampah_id: users.bank_sampah_id,
    })
    .from(transaksiSetor)
    .innerJoin(users, eq(users.id_user, transaksiSetor.nasabah_id))
    .where(eq(transaksiSetor.id_setor, id_setor))
    .limit(1);

  if (!trx) throw new NotFoundError("Transaksi tidak ditemukan");
  if (trx.is_cancelled)
    throw new AppError(
      "Transaksi sudah pernah dibatalkan",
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
      "Batas waktu pembatalan (24 jam) sudah habis",
      400,
      "CANCEL_EXPIRED",
    );

  const isTabung = trx.metode_bayar === "TABUNG";

  const updated = await db.transaction(async (tx) => {
    const [locked] = await tx
      .select({ is_cancelled: transaksiSetor.is_cancelled })
      .from(transaksiSetor)
      .where(eq(transaksiSetor.id_setor, id_setor))
      .for("update");

    if (!locked) throw new NotFoundError("Transaksi tidak ditemukan");
    if (locked.is_cancelled)
      throw new AppError(
        "Transaksi sudah pernah dibatalkan",
        409,
        "ALREADY_CANCELLED",
      );

    if (isTabung) {
      const [nasabahRow] = await tx
        .select({ total_saldo: users.total_saldo })
        .from(users)
        .where(eq(users.id_user, trx.nasabah_id))
        .for("update");

      if (!nasabahRow) throw new NotFoundError("Nasabah tidak ditemukan");

      const saldoSaatIni = Number(nasabahRow.total_saldo);
      const nominal = Number(trx.total_rp);
      if (saldoSaatIni < nominal) {
        throw new AppError(
          `Tidak dapat membatalkan setoran: saldo nasabah tidak mencukupi (saldo saat ini Rp${saldoSaatIni.toLocaleString("id-ID")}, dibutuhkan Rp${nominal.toLocaleString("id-ID")}). Lakukan penyesuaian saldo (adjustment) terlebih dahulu.`,
          409,
          "SALDO_TIDAK_CUKUP_UNTUK_CANCEL",
        );
      }

      await tx
        .update(users)
        .set({
          total_saldo: sql`${users.total_saldo} - ${trx.total_rp}`,
        })
        .where(eq(users.id_user, trx.nasabah_id));
    }

    const [updatedRow] = await tx
      .update(transaksiSetor)
      .set({ is_cancelled: true, alasan_batal })
      .where(eq(transaksiSetor.id_setor, id_setor))
      .returning();

    return updatedRow;
  });

  const pesanLog = isTabung
    ? `Petugas membatalkan transaksi setor ${id_setor} (TABUNG). Alasan: ${alasan_batal}. Saldo nasabah dikurangi ${trx.total_rp}`
    : `Petugas membatalkan transaksi setor ${id_setor} (JUAL LANGSUNG). Alasan: ${alasan_batal}. Tidak mempengaruhi saldo nasabah.`;

  await recordLog(actor.id_user, "CANCEL_TRANSAKSI_SETOR", pesanLog, {
    id_setor,
  });

  return updated;
}
