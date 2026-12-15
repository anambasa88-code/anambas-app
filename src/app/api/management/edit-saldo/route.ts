import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import {
  createAdjustmentSchema,
  adjustmentListQuerySchema,
} from "@/features/transaksi/adjustment/schema";
import { updateSaldoManual } from "@/features/transaksi/adjustment/commands";
import { getAdjustmentsByUnit } from "@/features/transaksi/adjustment/queries";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["PETUGAS", "ADMIN"]);
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const parsed = adjustmentListQuerySchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      bank_sampah_id: searchParams.get("bank_sampah_id") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await getAdjustmentsByUnit(parsed.data, {
      id_user: auth.user.id_user,
      peran: auth.user.peran,
      bank_sampah_id: auth.user.bank_sampah_id,
    });

    return NextResponse.json(result);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const headerKey = request.headers.get("X-Idempotency-Key")?.trim();

    const parsed = createAdjustmentSchema.safeParse({
      ...body,
      client_tx_id: headerKey || body.client_tx_id,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await updateSaldoManual(parsed.data, {
      id: auth.user.id_user,
      role: auth.user.peran,
      unitId: auth.user.bank_sampah_id,
    });

    return NextResponse.json(
      {
        message: result.is_duplicate
          ? "Penyesuaian saldo sudah tercatat sebelumnya"
          : "Saldo nasabah berhasil diperbarui",
        data: result.data,
      },
      { status: result.is_duplicate ? 200 : 201 }
    );
  } catch (e) {
    return handleError(e);
  }
}
