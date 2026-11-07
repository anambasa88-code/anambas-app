import { db } from "@/db";
import { unitBankSampah } from "@/db/schema";
import { eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import { recordLog } from "@/features/platform/log/commands";
import type { UpdateUnitInput } from "../schema";

export type UpdateUnitResult = {
  id_unit: number;
  nama_unit: string;
  alamat_unit: string;
};

export async function updateUnitAlamat(
  unitId: number,
  input: UpdateUnitInput,
  actor: { id_user: number },
): Promise<UpdateUnitResult> {
  const { result, before } = await db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        nama_unit: unitBankSampah.nama_unit,
        alamat_unit: unitBankSampah.alamat_unit,
      })
      .from(unitBankSampah)
      .where(eq(unitBankSampah.id_unit, unitId))
      .limit(1);

    if (!current) {
      throw new AppError("Unit tidak ditemukan", 404, "UNIT_NOT_FOUND");
    }

    if (input.nama_unit !== undefined && input.nama_unit.trim() !== current.nama_unit) {
      throw new AppError(
        "Nama unit tidak boleh diubah",
        400,
        "NAMA_UNIT_TERKUNCI",
      );
    }

    if (input.alamat_unit === undefined) {
      throw new AppError("Tidak ada field yang diubah", 400, "NO_CHANGE");
    }

    const [updated] = await tx
      .update(unitBankSampah)
      .set({ alamat_unit: input.alamat_unit })
      .where(eq(unitBankSampah.id_unit, unitId))
      .returning({
        id_unit: unitBankSampah.id_unit,
        nama_unit: unitBankSampah.nama_unit,
        alamat_unit: unitBankSampah.alamat_unit,
      });

    return { result: updated, before: current };
  });

  await recordLog(
    actor.id_user,
    "UPDATE_UNIT_BANK_SAMPAH",
    `Mengubah alamat unit "${result.nama_unit}" (ID: ${result.id_unit})`,
    { before, after: result },
  );

  return result;
}