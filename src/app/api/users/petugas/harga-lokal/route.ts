import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { setHargaLokalSchema } from "@/features/master-data/harga-lokal/schema";
import { getHargaLokalByUnit } from "@/features/master-data/harga-lokal/queries";
import { setHargaLokal } from "@/features/master-data/harga-lokal/commands";
import { AppError } from "@/lib/errors";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const unitId = auth.user.bank_sampah_id;
    if (!unitId) throw new AppError("Unit tidak ditemukan", 400, "UNIT_NOT_FOUND");

    const data = await getHargaLokalByUnit(unitId);
    return NextResponse.json({ data, unitId });
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const unitId = auth.user.bank_sampah_id;
    if (!unitId) throw new AppError("Unit tidak ditemukan", 400, "UNIT_NOT_FOUND");

    const input = setHargaLokalSchema.parse(await request.json());
    const data = await setHargaLokal(input, unitId, {
      id_user: auth.user.id_user,
      peran: auth.user.peran,
      bank_sampah_id: auth.user.bank_sampah_id,
    });
    return NextResponse.json(
      { message: "Harga lokal berhasil diset/update", data },
      { status: 200 },
    );
  } catch (e) {
    return handleError(e);
  }
}