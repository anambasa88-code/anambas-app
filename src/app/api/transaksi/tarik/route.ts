import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { createPenarikanSchema } from "@/features/transaksi/tarik/schema";
import { createPenarikan } from "@/features/transaksi/tarik/commands";

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const input = createPenarikanSchema.parse(await request.json());
    const data = await createPenarikan(input, auth.user);

    return NextResponse.json(
      { message: "Penarikan berhasil", data },
      { status: 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}