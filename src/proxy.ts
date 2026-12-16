// src/proxy.ts
import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify, type JWTPayload } from 'jose';

type UserRole = 'NASABAH' | 'PETUGAS' | 'ADMIN';

interface AuthTokenPayload extends JWTPayload {
  id_user?: number;
  peran?: UserRole;
  bank_sampah_id?: number | null;
}

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'kuncirahasia123'
);

const ROLE_MAP: Record<string, UserRole> = {
  nasabah: 'NASABAH',
  petugas: 'PETUGAS',
  admin: 'ADMIN',
};

async function handleProxyRequest(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // 1. PROTECT API ROUTES
  if (pathname.startsWith('/api/')) {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.split(' ')[1];

    if (!token) {
      return NextResponse.json(
        { message: 'Akses ditolak. Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }

    try {
      const { payload } = await jwtVerify<AuthTokenPayload>(token, SECRET);
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('user-data', JSON.stringify(payload));

      return NextResponse.next({
        request: { headers: requestHeaders },
      });
    } catch {
      return NextResponse.json(
        { message: 'Sesi habis atau token tidak valid. Silakan login ulang.' },
        { status: 401 }
      );
    }
  }

  // 2. PROTECT FRONTEND DASHBOARD ROUTES
  if (pathname.startsWith('/dashboard/')) {
    const token = request.cookies.get('bs_token')?.value;

    if (!token) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      const { payload } = await jwtVerify<AuthTokenPayload>(token, SECRET);
      const userRole = payload.peran;
      const pathRole = pathname.split('/')[2]; // nasabah | petugas | admin
      const requiredRole = pathRole ? ROLE_MAP[pathRole] : undefined;

      // Redirect ke dashboard milik role yang sesuai jika salah kamar
      if (requiredRole && userRole && userRole !== requiredRole) {
        const userDashboard = `/dashboard/${userRole.toLowerCase()}/dashboard`;
        return NextResponse.redirect(new URL(userDashboard, request.url));
      }

      return NextResponse.next();
    } catch {
      const loginUrl = new URL('/auth/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const start = performance.now();
  const response = await handleProxyRequest(request);

  // Tampilkan log durasi (ms) di terminal saat npm run start (production mode)
  if (process.env.NODE_ENV === 'production') {
    const durationMs = (performance.now() - start).toFixed(1);
    const { pathname, search } = request.nextUrl;
    console.log(
      `[PROXY] ${request.method} ${pathname}${search} ${response.status} in ${durationMs}ms`
    );
  }

  return response;
}

export const config = {
  matcher: [
    '/api/users/:path*',
    '/api/management/:path*',
    '/api/petugas/:path*',
    '/api/transaksi/:path*',
    '/dashboard/:path*',
  ],
};
