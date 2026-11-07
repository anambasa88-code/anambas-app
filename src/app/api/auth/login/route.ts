import { NextResponse } from 'next/server';
import { verifyLogin } from '@/features/auth/login/commands';
import { loginInputSchema } from '@/features/auth/login/schema';
import { buatToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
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
        message: 'Login Berhasil!',
        token,
        user: {
          nickname: user.nickname,
          peran: user.peran,
          must_change_pin: user.must_change_pin,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login gagal.';
    return NextResponse.json({ message }, { status: 401 });
  }
}