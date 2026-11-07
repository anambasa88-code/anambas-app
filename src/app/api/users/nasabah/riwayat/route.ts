import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { riwayatQuerySchema } from "@/features/users/nasabah/riwayat/schema";
import { getNasabahHistory } from "@/features/users/nasabah/riwayat/queries";

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["NASABAH"]);
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const input = riwayatQuerySchema.parse({
      type: searchParams.get("type") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    const result = await getNasabahHistory(auth.user.id_user, input);
    return NextResponse.json(result);
  } catch (e) {
    return handleError(e);
  }
}