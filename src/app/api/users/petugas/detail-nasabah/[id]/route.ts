import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";
import { detailNasabahParamsSchema } from "@/features/users/petugas/detail-nasabah/schema";
import { getDetailNasabah } from "@/features/users/petugas/detail-nasabah/queries";
import { riwayatQuerySchema } from "@/features/users/nasabah/riwayat/schema";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireRole(request, ["PETUGAS"]);
    if ("error" in auth) return auth.error;

    const rawParams = await params;
    const parsedParams = detailNasabahParamsSchema.safeParse(rawParams);
    if (!parsedParams.success) {
      throw new AppError("ID nasabah tidak valid", 400, "INVALID_ID");
    }

    const { searchParams } = new URL(request.url);
    const riwayatInput = riwayatQuerySchema.parse({
      type: searchParams.get("type") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    const result = await getDetailNasabah(
      parsedParams.data.id,
      auth.user.bank_sampah_id,
      riwayatInput,
    );

    return NextResponse.json({
      message: "Data berhasil diambil",
      ...result,
    });
  } catch (e) {
    return handleError(e);
  }
}