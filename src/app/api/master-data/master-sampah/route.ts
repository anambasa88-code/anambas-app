import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import {
  listMasterSampahQuerySchema,
  createMasterSampahSchema,
} from "@/features/master-data/master-sampah/schema";
import { listMasterSampah } from "@/features/master-data/master-sampah/queries";
import { createMasterSampah } from "@/features/master-data/master-sampah/commands";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN", "PETUGAS"]);
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const isAdmin = auth.user.peran === "ADMIN";

    const parsed = listMasterSampahQuerySchema.safeParse({
      showAll: isAdmin ? searchParams.get("showAll") ?? undefined : undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      unitId: isAdmin
        ? searchParams.get("unitId") ?? undefined
        : auth.user.bank_sampah_id ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    // Petugas: paksa activeOnly & limit besar (default lama)
    const params = isAdmin
      ? parsed.data
      : { ...parsed.data, showAll: false, limit: parsed.data.limit || 500 };

    const result = await listMasterSampah(params);

    return NextResponse.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = createMasterSampahSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const created = await createMasterSampah(parsed.data, auth.user.id_user);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}