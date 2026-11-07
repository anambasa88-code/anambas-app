import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { updateNasabahSchema } from "@/features/users/nasabah/schema";
import { getNasabahProfile } from "@/features/users/nasabah/queries";
import { updateNasabah } from "@/features/users/nasabah/commands";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const auth = await requireRole(request, ["PETUGAS", "ADMIN"]);
   if ("error" in auth) return auth.error;

    const { id } = await params;
    const data = await getNasabahProfile(Number(id));
    if (!data) {
      return NextResponse.json({ error: "Nasabah tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch (e) {
    return handleError(e);
  }
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const auth = await requireRole(request, ["PETUGAS", "ADMIN"]);
    if ("error" in auth) return auth.error;

    const { id } = await params;
    const body = await request.json();
    const parsed = updateNasabahSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updated = await updateNasabah(Number(id), parsed.data, {
      role: auth.user.peran,
      unitId: auth.user.bank_sampah_id,
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (e) {
    return handleError(e);
  }
}