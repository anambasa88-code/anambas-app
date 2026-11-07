import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { updatePetugasSchema } from "@/features/users/petugas/schema";
import { updatePetugas } from "@/features/users/petugas/commands";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const input = updatePetugasSchema.parse(await request.json());
    const data = await updatePetugas(id, input, {
      id: auth.user.id_user,
      role: auth.user.peran,
    });

    return NextResponse.json(
      { success: true, message: "Data petugas diperbarui", data },
      { status: 200 },
    );
  } catch (e) {
    return handleError(e);
  }
}