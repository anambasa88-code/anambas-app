import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { AppError } from "@/lib/errors";
import {
  unitIdParamsSchema,
  updateUnitSchema,
} from "@/features/users/admin/unit-bank-sampah/schema";
import { getUnitById } from "@/features/users/admin/unit-bank-sampah/queries";
import { updateUnitAlamat } from "@/features/users/admin/unit-bank-sampah/commands";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const parsed = unitIdParamsSchema.safeParse(await params);
    if (!parsed.success) {
      throw new AppError("ID unit tidak valid", 400, "INVALID_ID");
    }

    const unit = await getUnitById(parsed.data.id);
    return NextResponse.json({ success: true, data: unit });
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const parsedParams = unitIdParamsSchema.safeParse(await params);
    if (!parsedParams.success) {
      throw new AppError("ID unit tidak valid", 400, "INVALID_ID");
    }

    const input = updateUnitSchema.parse(await request.json());
    const updated = await updateUnitAlamat(
      parsedParams.data.id,
      input,
      auth.user,
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (e) {
    return handleError(e);
  }
}