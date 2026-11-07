import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";
import { petugasDashboardQuerySchema } from "@/features/users/petugas/dashboard/schema";
import { getPetugasDashboard } from "@/features/users/petugas/dashboard/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    if (auth.user.bank_sampah_id === null) {
      throw new AppError(
        "Petugas belum terhubung ke unit bank sampah",
        400,
        "PETUGAS_TANPA_UNIT",
      );
    }

    const { searchParams } = new URL(request.url);
    const opts = petugasDashboardQuerySchema.parse({
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
    });

    const data = await getPetugasDashboard(auth.user.bank_sampah_id, opts);
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}