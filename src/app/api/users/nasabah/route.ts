import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import {
  listNasabahQuerySchema,
  createNasabahSchema,
} from "@/features/users/nasabah/schema";
import { listNasabah } from "@/features/users/nasabah/queries";
import { createNasabah } from "@/features/users/nasabah/commands";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(request, "PETUGAS");
    if ("error" in auth) return auth.error;

    if (!auth.user.bank_sampah_id) {
      return NextResponse.json(
        { error: "Akun petugas belum terikat unit" },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const parsed = listNasabahQuerySchema.safeParse({
      unitId: auth.user.bank_sampah_id,
      search: searchParams.get("search") || undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const result = await listNasabah(parsed.data);
    return NextResponse.json(result);
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["ADMIN", "PETUGAS"]);
    if ("error" in auth) return auth.error;

    if (auth.user.peran === "PETUGAS" && !auth.user.bank_sampah_id) {
      return NextResponse.json(
        { error: "Akun petugas belum terikat unit" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = createNasabahSchema.safeParse({
      ...body,
      unit_id:
        auth.user.peran === "PETUGAS"
          ? auth.user.bank_sampah_id
          : body.unit_id,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const created = await createNasabah(parsed.data, {
      id: auth.user.id_user,
      role: auth.user.peran,
      unitId: auth.user.bank_sampah_id,
    });

    return NextResponse.json(
      { success: true, message: "Nasabah berhasil didaftarkan", data: created },
      { status: 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}