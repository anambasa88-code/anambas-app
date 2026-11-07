import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { moderationTargetSchema } from "@/features/auth/moderation/schema";
import { resetPinHierarki } from "@/features/auth/moderation/commands";

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN", "PETUGAS"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = moderationTargetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    await resetPinHierarki(parsed.data, {
      id: auth.user.id_user,
      role: auth.user.peran,
      unitId: auth.user.bank_sampah_id,
    });

    return NextResponse.json({
      message: `PIN user ID ${parsed.data.targetUserId} berhasil di-reset ke default.`,
    });
  } catch (e) {
    return handleError(e);
  }
}