import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { createAdjustmentSchema } from "@/features/transaksi/adjustment/schema";
import { updateSaldoManual } from "@/features/transaksi/adjustment/commands";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = createAdjustmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const nasabahUpdated = await updateSaldoManual(parsed.data, {
      id: auth.user.id_user,
      role: auth.user.peran,
      unitId: auth.user.bank_sampah_id,
    });

    return NextResponse.json({
      message: "Saldo nasabah berhasil diperbarui",
      data: nasabahUpdated,
    });
  } catch (e) {
    return handleError(e);
  }
}