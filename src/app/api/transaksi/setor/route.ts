import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { createSetoranSchema } from "@/features/transaksi/setor/schema";
import { createSetoranBulk } from "@/features/transaksi/setor/commands";

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const headerKey = request.headers.get("X-Idempotency-Key")?.trim();

    const input = createSetoranSchema.parse({
      ...body,
      client_tx_id: headerKey || body.client_tx_id,
    });

    const result = await createSetoranBulk(input, {
      id_user: auth.user.id_user,
      peran: auth.user.peran,
      bank_sampah_id: auth.user.bank_sampah_id,
    });

    return NextResponse.json(
      {
        message: result.is_duplicate
          ? "Setoran sudah tercatat sebelumnya"
          : "Setoran berhasil dicatat",
        data: result.data,
      },
      { status: result.is_duplicate ? 200 : 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}
