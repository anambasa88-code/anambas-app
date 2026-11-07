import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { getAdjustmentsByNasabah } from "@/features/users/nasabah/adjustments/queries";

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["NASABAH"]);
    if ("error" in auth) return auth.error;

    const data = await getAdjustmentsByNasabah(auth.user.id_user);
    return NextResponse.json({ data }, { status: 200 });
  } catch (e) {
    return handleError(e);
  }
}