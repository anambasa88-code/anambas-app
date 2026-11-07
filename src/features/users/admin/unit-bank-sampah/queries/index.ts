import { db } from "@/db";
import { unitBankSampah } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";

export type UnitRow = {
  id_unit: number;
  nama_unit: string;
  alamat_unit: string;
};

export async function getAllUnits(): Promise<UnitRow[]> {
  return await db
    .select({
      id_unit: unitBankSampah.id_unit,
      nama_unit: unitBankSampah.nama_unit,
      alamat_unit: unitBankSampah.alamat_unit,
    })
    .from(unitBankSampah)
    .orderBy(asc(unitBankSampah.nama_unit));
}

export async function getUnitById(id: number): Promise<UnitRow> {
  const [row] = await db
    .select({
      id_unit: unitBankSampah.id_unit,
      nama_unit: unitBankSampah.nama_unit,
      alamat_unit: unitBankSampah.alamat_unit,
    })
    .from(unitBankSampah)
    .where(eq(unitBankSampah.id_unit, id))
    .limit(1);

  if (!row) {
    throw new AppError("Unit tidak ditemukan", 404, "UNIT_NOT_FOUND");
  }
  return row;
}