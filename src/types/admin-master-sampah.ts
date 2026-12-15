export type KategoriSampah =
  | "PLASTIK"
  | "KERTAS"
  | "LOGAM"
  | "CAMPURAN"
  | "LAINNYA";

export type KategoriFilterTab = "SEMUA" | KategoriSampah;

export type CategoryColorKey =
  | "emerald"
  | "sky"
  | "slate"
  | "indigo"
  | "neutral";

export interface MasterSampahItem {
  id_barang: number;
  nama_barang: string;
  kategori_utama: KategoriSampah;
  keterangan_pusat?: string | null;
  harga_pusat: number | string;
  batas_bawah: number | string;
  batas_atas: number | string;
  is_active: boolean;
  updated_at?: string;
}

export interface MasterSampahListResponse {
  data: MasterSampahItem[];
  total: number;
}

export interface MasterSampahFormState {
  nama_barang: string;
  kategori_utama: KategoriSampah;
  keterangan_pusat: string;
  harga_pusat: string;
  batas_bawah: string;
  batas_atas: string;
}

export type MasterSampahErrorField =
  | keyof MasterSampahFormState
  | "harga_range";

export type MasterSampahFormErrors = Partial<
  Record<MasterSampahErrorField, string>
>;

export interface MasterSampahModalProps {
  isOpen: boolean;
  onClose: (shouldRefresh?: boolean) => void;
  editData?: MasterSampahItem | null;
  defaultKategori?: KategoriSampah;
}
