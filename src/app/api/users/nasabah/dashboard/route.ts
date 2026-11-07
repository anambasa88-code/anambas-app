import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { getNasabahDashboard } from "@/features/users/nasabah/dashboard/queries";

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["NASABAH"]);
    if ("error" in auth) return auth.error;
    const data = await getNasabahDashboard(auth.user.id_user);
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}