export type UserRole = "NASABAH" | "PETUGAS" | "ADMIN";

export interface UnitOption {
  id: number;
  prefix: string;
  nama: string;
}

export interface RoleOption {
  value: UserRole;
  label: string;
  roleCode: "N" | "P" | null;
}

export interface LoginRequestPayload {
  nickname: string;
  pin: string;
}

export interface LoginUserProfile {
  id_user?: number;
  nickname: string;
  nama_lengkap?: string;
  peran: UserRole;
  bank_sampah_id?: number | null;
  nama_unit?: string | null;
  must_change_pin?: boolean;
}

export interface LoginApiResponse {
  message?: string;
  token?: string;
  user?: LoginUserProfile;
}

export interface CachedProfileSnapshot {
  nickname: string;
  fullName: string;
  role: UserRole;
  unitId: number | null;
  unitName: string;
}
