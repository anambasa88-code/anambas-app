import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { daftarTransaksiQuerySchema } from "@/features/transaksi/daftar/schema";
import { getTransaksiByUnit } from "@/features/transaksi/daftar/queries";

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const url = new URL(request.url);
    const input = daftarTransaksiQuerySchema.parse(
      Object.fromEntries(url.searchParams.entries())
    );

    const data = await getTransaksiByUnit(input, auth.user);
    return NextResponse.json({ message: "OK", data });
  } catch (e) {
    return handleError(e);
  }
}