export interface NasabahItem {
  id?: number;
  id_user: number;
  nama_lengkap: string;
  nickname?: string;
  nik?: string;
  no_hp?: string;
  desa?: string;
  alamat?: string;
  jenis_kelamin?: "LAKI_LAKI" | "PEREMPUAN" | string;
  total_saldo: number;
  is_blocked?: boolean;
  unit_id?: number;
  created_at?: string;
}

export interface PaginationMeta {
  page?: number;
  total: number;
  totalPages: number;
  limit: number;
}

export type JenisAksiSaldo = "TAMBAH" | "KURANG";

export interface EditSaldoPayload {
  nasabah_id: number;
  jenis_aksi: JenisAksiSaldo;
  nominal: number;
  alasan: string;
  waktu: string;
}

export interface DetailNasabahSummary {
  total_kg?: number;
  total_setor_rp?: number;
  total_tarik_rp?: number;
  total_transaksi_setor?: number;
  total_transaksi_tarik?: number;
  per_kategori?: Record<string, number>;
  [key: string]: unknown;
}

export interface DetailTransaksiItem {
  id?: number | string;
  group_id?: number | string;
  id_setor?: number | string;
  id_tarik?: number | string;
  jenis: "SETOR" | "TARIK" | string;
  metode_bayar?: "TABUNG" | "JUAL_LANGSUNG" | string | null;
  status?: string;
  alasan_batal?: string | null;
  is_cancelled?: boolean;
  waktu: string;
  synced_at?: string | null;
  is_offline_sync?: boolean;
  total_rp?: number;
  jumlah_tarik?: number;
  jumlah?: number;
  berat?: number;
  harga_per_kg?: number;
  catatan_petugas?: string | null;
  catatan_tarik?: string | null;
  barang?: {
    nama?: string;
    tipe?: string;
  };
  detail_items?: unknown[];
  isBatal?: boolean;
  subItems?: unknown[];
  totalGroupRp?: number;
}



export interface DetailNasabahResponse {
  nasabah: NasabahItem | null;
  data: DetailTransaksiItem[];
  summary?: DetailNasabahSummary;
  pagination?: PaginationMeta;
  _fromCache?: boolean;
}
