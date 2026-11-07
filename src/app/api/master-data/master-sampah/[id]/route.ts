import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { updateMasterSampahSchema } from "@/features/master-data/master-sampah/schema";
import { getMasterSampahById } from "@/features/master-data/master-sampah/queries";
import {
  updateMasterSampah,
  softDeleteMasterSampah,
} from "@/features/master-data/master-sampah/commands";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const auth = await requireRole(request, ["ADMIN", "PETUGAS"]);
   if ("error" in auth) return auth.error;

    const { id } = await params;
    const unitId =
      auth.user.peran === "PETUGAS"
        ? auth.user.bank_sampah_id ?? undefined
        : undefined;

    const data = await getMasterSampahById(Number(id), unitId);
    return NextResponse.json({ success: true, data });
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
   if ("error" in auth) return auth.error;

    const { id } = await params;
    const body = await request.json();
    const parsed = updateMasterSampahSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updated = await updateMasterSampah(
      Number(id),
      parsed.data,
      auth.user.id_user,
    );
    return NextResponse.json({ success: true, data: updated });
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
   if ("error" in auth) return auth.error;

    const { id } = await params;
    const updated = await softDeleteMasterSampah(Number(id), auth.user.id_user);
    return NextResponse.json({
      success: true,
      message: "Barang dinonaktifkan",
      data: updated,
    });
  } catch (e) {
    return handleError(e);
  }
}