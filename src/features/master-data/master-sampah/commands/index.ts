import { eq } from "drizzle-orm";
import { db } from "@/db";
import { masterSampah, historyHarga } from "@/db/schema";
import { recordLog } from "@/features/platform/log/commands";
import { NotFoundError } from "@/lib/errors";
import type {
  CreateMasterSampahInput,
  UpdateMasterSampahInput,
} from "../schema";

export async function createMasterSampah(
  input: CreateMasterSampahInput,
  adminId: number,
) {
  return await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(masterSampah)
      .values({
        nama_barang: input.nama_barang,
        kategori_utama: input.kategori_utama,
        keterangan_pusat: input.keterangan_pusat ?? "",
        harga_pusat: input.harga_pusat.toFixed(2),
        batas_atas: input.batas_atas.toFixed(2),
        batas_bawah: input.batas_bawah.toFixed(2),
        is_active: true,
      })
      .returning();

    await recordLog(
      adminId,
      "CREATE_MASTER_SAMPAH",
      `Menambah master sampah "${input.nama_barang}" (ID: ${created.id_barang})`,
      created,
    );
    return created;
  });
}

export async function updateMasterSampah(
  barangId: number,
  input: UpdateMasterSampahInput,
  adminId: number,
) {
  const [lama] = await db
    .select()
    .from(masterSampah)
    .where(eq(masterSampah.id_barang, barangId))
    .limit(1);

  if (!lama) throw new NotFoundError("Barang tidak ditemukan");

  return await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(masterSampah)
      .set({
        nama_barang: input.nama_barang ?? lama.nama_barang,
        keterangan_pusat: input.keterangan_pusat ?? lama.keterangan_pusat,
        harga_pusat:
          input.harga_pusat !== undefined
            ? input.harga_pusat.toFixed(2)
            : lama.harga_pusat,
        batas_atas:
          input.batas_atas !== undefined
            ? input.batas_atas.toFixed(2)
            : lama.batas_atas,
        batas_bawah:
          input.batas_bawah !== undefined
            ? input.batas_bawah.toFixed(2)
            : lama.batas_bawah,
        is_active: input.is_active ?? lama.is_active,
      })
      .where(eq(masterSampah.id_barang, barangId))
      .returning();

    if (
      input.harga_pusat !== undefined &&
      input.harga_pusat !== parseFloat(lama.harga_pusat)
    ) {
      await tx.insert(historyHarga).values({
        barang_id: barangId,
        bank_sampah_id: null,
        harga_lama: lama.harga_pusat,
        harga_baru: input.harga_pusat.toFixed(2),
        diubah_oleh: adminId,
      });
    }

    await recordLog(
      adminId,
      "UPDATE_MASTER_SAMPAH",
      `Mengubah master sampah "${lama.nama_barang}" (ID: ${barangId})`,
      { before: lama, after: updated },
    );
    return updated;
  });
}

export async function softDeleteMasterSampah(barangId: number, adminId: number) {
  const [lama] = await db
    .select()
    .from(masterSampah)
    .where(eq(masterSampah.id_barang, barangId))
    .limit(1);

  if (!lama) throw new NotFoundError("Barang tidak ditemukan");

  return await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(masterSampah)
      .set({ is_active: false })
      .where(eq(masterSampah.id_barang, barangId))
      .returning();

    await recordLog(
      adminId,
      "SOFT_DELETE_MASTER_SAMPAH",
      `Menonaktifkan master sampah "${lama.nama_barang}" (ID: ${barangId})`,
      { id_barang: barangId },
    );
    return updated;
  });
}