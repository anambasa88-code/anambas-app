export type JenisKelamin = "LAKI_LAKI" | "PEREMPUAN";

export interface UnitOptionItem {
  id_unit?: number;
  id?: number;
  nama_unit: string;
}

export interface PetugasItem {
  id_user: number;
  nama_lengkap: string;
  nickname: string;
  nik?: string | null;
  jenis_kelamin: JenisKelamin;
  bank_sampah_id?: number | null;
  nama_unit?: string | null;
  unit?: {
    nama_unit?: string | null;
  } | null;
  is_blocked: boolean;
}

export interface PetugasPaginationMeta {
  total: number;
  totalPages: number;
}

export interface PetugasListResponse {
  data: PetugasItem[];
  pagination: PetugasPaginationMeta;
}

export interface PetugasFormState {
  nama_lengkap: string;
  jenis_kelamin: JenisKelamin;
  unit_id: string;
  nik: string;
}

export interface PetugasConfirmAction {
  type: "reset" | "unblock";
  item: PetugasItem;
}

export interface TambahPetugasModalProps {
  isOpen: boolean;
  onClose: (shouldRefresh?: boolean) => void;
  editData?: PetugasItem | null;
}
