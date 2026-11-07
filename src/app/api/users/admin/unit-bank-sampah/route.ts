import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { getAllUnits } from "@/features/users/admin/unit-bank-sampah/queries";

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const units = await getAllUnits();
    return NextResponse.json({
      success: true,
      data: units,
      total: units.length,
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Penambahan unit dinonaktifkan. Hubungi developer untuk setup unit baru.",
    },
    { status: 403 },
  );
}