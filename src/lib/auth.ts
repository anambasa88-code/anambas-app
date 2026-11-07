import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "kuncirahasia123",
);

export interface AuthUser {
  id_user: number;
  peran: "ADMIN" | "PETUGAS" | "NASABAH";
  bank_sampah_id: number | null;
  nickname: string | null;
}

export interface TokenPayload extends AuthUser {}

export async function buatToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
}

export async function verifikasiToken(
  token: string,
): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (
      typeof payload.id_user !== "number" ||
      typeof payload.peran !== "string" ||
      !["ADMIN", "PETUGAS", "NASABAH"].includes(payload.peran)
    ) {
      return null;
    }
    return {
      id_user: payload.id_user,
      peran: payload.peran as AuthUser["peran"],
      bank_sampah_id:
        typeof payload.bank_sampah_id === "number"
          ? payload.bank_sampah_id
          : null,
      nickname:
        typeof payload.nickname === "string" ? payload.nickname : null,
    };
  } catch (e) {
    console.error("Token verification failed:", (e as Error).message);
    return null;
  }
}

export async function getCurrentUser(
  request: NextRequest | Request,
): Promise<AuthUser | null> {
  const header =
    request.headers.get("authorization") ??
    request.headers.get("Authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return verifikasiToken(header.slice(7));
}

type Role = AuthUser["peran"];
type RequireResult =
  | { user: AuthUser; error?: never }
  | { user?: never; error: NextResponse };

export async function requireRole(
  request: NextRequest | Request,
  roles: Role | Role[],
): Promise<RequireResult> {
  const user = await getCurrentUser(request);
  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(user.peran)) {
    return {
      error: NextResponse.json({ error: "Akses ditolak" }, { status: 403 }),
    };
  }
  return { user };
}