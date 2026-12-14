import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await db.select({ id: users.id_user }).from(users).limit(1);

    return NextResponse.json({
      ok: true,
      message: 'Supabase tetap aktif',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[CRON_KEEP_ALIVE_ERROR]:', error);
    return NextResponse.json(
      { ok: false, error: 'Gagal ping database' },
      { status: 500 }
    );
  }
}
