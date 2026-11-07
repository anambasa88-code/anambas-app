import { db } from "@/db";
import { hargaLokalUnit, masterSampah } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import { recordLog } from "@/features/platform/log/commands";
import type { SetHargaLokalInput } from "../schema";

type Actor = {
  id_user: number;
  peran: "ADMIN" | "PETUGAS" | "NASABAH";
  bank_sampah_id: number | null;
};

export type SetHargaLokalResult = {
  id_harga_lokal: number;
  barang_id: number;
  bank_sampah_id: number;
  harga_lokal: string;
};

export async function setHargaLokal(
  input: SetHargaLokalInput,
  unitId: number,
  actor: Actor,
): Promise<SetHargaLokalResult> {
  if (actor.peran === "PETUGAS" && actor.bank_sampah_id !== unitId) {
    throw new AppError(
      "Petugas hanya boleh mengubah harga lokal di unitnya sendiri",
      403,
      "BUKAN_UNIT_ANDA",
    );
  }
  if (actor.peran !== "ADMIN" && actor.peran !== "PETUGAS") {
    throw new AppError("Akses ditolak", 403, "FORBIDDEN");
  }

  const [master] = await db
    .select({
      nama_barang: masterSampah.nama_barang,
      batas_bawah: masterSampah.batas_bawah,
      batas_atas: masterSampah.batas_atas,
    })
    .from(masterSampah)
    .where(eq(masterSampah.id_barang, input.barangId))
    .limit(1);

  if (!master) {
    throw new AppError(
      "Barang tidak terdaftar di database pusat",
      404,
      "BARANG_NOT_FOUND",
    );
  }

  const bawah = Number(master.batas_bawah);
  const atas = Number(master.batas_atas);
  if (input.hargaLokal < bawah || input.hargaLokal > atas) {
    throw new AppError(
      `Harga Rp${input.hargaLokal} ditolak. Minimal: Rp${bawah}, Maksimal: Rp${atas}`,
      400,
      "HARGA_DI_LUAR_BATAS",
    );
  }

  const { result, harga_lama } = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ harga_lokal: hargaLokalUnit.harga_lokal })
      .from(hargaLokalUnit)
      .where(
        and(
          eq(hargaLokalUnit.barang_id, input.barangId),
          eq(hargaLokalUnit.bank_sampah_id, unitId),
        ),
      )
      .limit(1);

    const hargaBaru = input.hargaLokal.toFixed(2);

    const [row] = await tx
      .insert(hargaLokalUnit)
      .values({
        barang_id: input.barangId,
        bank_sampah_id: unitId,
        harga_lokal: hargaBaru,
      })
      .onConflictDoUpdate({
        target: [hargaLokalUnit.barang_id, hargaLokalUnit.bank_sampah_id],
        set: { harga_lokal: hargaBaru },
      })
      .returning({
        id_harga_lokal: hargaLokalUnit.id_harga_lokal,
        barang_id: hargaLokalUnit.barang_id,
        bank_sampah_id: hargaLokalUnit.bank_sampah_id,
        harga_lokal: hargaLokalUnit.harga_lokal,
      });

    return { result: row, harga_lama: existing?.harga_lokal ?? null };
  });

  const aksi = harga_lama ? "UPDATE_HARGA_LOKAL" : "CREATE_HARGA_LOKAL";
  const detail = harga_lama
    ? `Mengubah harga ${master.nama_barang} dari ${harga_lama} → ${input.hargaLokal}`
    : `Membuat harga lokal ${master.nama_barang} = ${input.hargaLokal}`;

  await recordLog(actor.id_user, aksi, detail, {
    unitId,
    barangId: input.barangId,
    hargaBaru: input.hargaLokal,
    hargaLama: harga_lama ? Number(harga_lama) : null,
  });

  return result;
}