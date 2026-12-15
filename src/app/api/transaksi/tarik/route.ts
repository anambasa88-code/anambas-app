import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { createPenarikanSchema } from "@/features/transaksi/tarik/schema";
import { createPenarikan } from "@/features/transaksi/tarik/commands";

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const headerKey = request.headers.get("X-Idempotency-Key")?.trim();

    const input = createPenarikanSchema.parse({
      ...body,
      client_tx_id: headerKey || body.client_tx_id,
    });

    const result = await createPenarikan(input, auth.user);

    return NextResponse.json(
      {
        message: result.is_duplicate
          ? "Penarikan sudah tercatat sebelumnya"
          : "Penarikan berhasil",
        data: result.data,
      },
      { status: result.is_duplicate ? 200 : 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}
