import { NextResponse } from 'next/server';
import { changePin } from '@/features/auth/change-pin/commands';
import { changePinInputSchema } from '@/features/auth/change-pin/schema';
import { verifikasiToken } from '@/lib/auth';

export async function PATCH(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.split(' ')[1];
    const payload = await verifikasiToken(token ?? '');

    if (!payload?.id_user) {
      return NextResponse.json(
        { message: 'Sesi tidak valid atau telah berakhir.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = changePinInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
        { status: 400 }
      );
    }

    await changePin(payload.id_user as number, parsed.data.old_pin, parsed.data.new_pin);

    return NextResponse.json({ message: 'PIN berhasil diperbarui.' }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal ganti PIN.';
    return NextResponse.json({ message }, { status: 400 });
  }
}