import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { getProfile } from "@/features/users/profile/queries";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN", "PETUGAS", "NASABAH"]);
    if ("error" in auth) return auth.error;

    const profile = await getProfile(auth.user.id_user);
    if (!profile) {
      return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json(profile);
  } catch (e) {
    return handleError(e);
  }
}