import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { listPetugasQuerySchema, createPetugasSchema, } from "@/features/users/petugas/schema";
import { listPetugas } from "@/features/users/petugas/queries";
import { createPetugas } from "@/features/users/petugas/commands";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const parsed = listPetugasQuerySchema.safeParse({
      search: searchParams.get("search") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      unitId: searchParams.get("unitId") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const result = await listPetugas(parsed.data);
    return NextResponse.json(result);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = createPetugasSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const created = await createPetugas(parsed.data, {
      id: auth.user.id_user,
      role: auth.user.peran,
    });
    return NextResponse.json(
      { success: true, message: "Petugas berhasil ditambahkan", data: created },
      { status: 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}