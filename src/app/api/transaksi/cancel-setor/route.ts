import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { cancelSetoranSchema } from "@/features/transaksi/setor/schema";
import { cancelSetoran } from "@/features/transaksi/setor/commands";

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const input = cancelSetoranSchema.parse(await request.json());
    const data = await cancelSetoran(input, auth.user);

    return NextResponse.json(
      { message: "Transaksi berhasil dibatalkan", data },
      { status: 200 },
    );
  } catch (e) {
    return handleError(e);
  }
}