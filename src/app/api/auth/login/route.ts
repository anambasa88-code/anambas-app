import { NextResponse } from "next/server";
import { verifyLogin } from "@/features/auth/login/commands";
import { loginInputSchema } from "@/features/auth/login/schema";
import { buatToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Format payload JSON tidak valid." },
        { status: 400 }
      );
    }

    const parsed = loginInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
        { status: 400 }
      );
    }

    const { nickname, pin } = parsed.data;
    const user = await verifyLogin(nickname, pin);

    const token = await buatToken({
      id_user: user.id_user,
      peran: user.peran,
      bank_sampah_id: user.bank_sampah_id,
      nickname: user.nickname,
    });

    return NextResponse.json(
      {
        message: "Login Berhasil!",
        token,
        user: {
          id_user: user.id_user,
          nickname: user.nickname,
          nama_lengkap: user.nama_lengkap,
          peran: user.peran,
          bank_sampah_id: user.bank_sampah_id,
          nama_unit: user.nama_unit,
          must_change_pin: user.must_change_pin,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login gagal.";
    return NextResponse.json({ message }, { status: 401 });
  }
}
