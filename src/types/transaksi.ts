import type { LucideIcon } from "lucide-react";

export interface CategoryTabConfig {
  value: string;
  label: string;
  icon: LucideIcon;
}

export interface NasabahMaster {
  id_user?: number;
  nama_lengkap?: string;
  nickname?: string;
  nik?: string;
  total_saldo?: number;
}

export interface BarangMaster {
  id_barang: number;
  nama_barang: string;
  kategori_utama: string;
  harga_pusat?: number;
  harga_aktif?: number;
  harga_lokal?: number | null;
  batas_bawah?: number;
  batas_atas?: number;
}

export interface CartItem {
  barang_id: number;
  nama_barang: string;
  berat: number;
  tipe_setoran: string;
  tipe_harga: string;
  harga_manual: number;
  harga_deal: number;
  total_rp: number;
}

export interface SetorPayload {
  nasabah_id: number;
  metode_bayar: string;
  catatan_petugas: string;
  tipe_setoran: string;
  waktu: string;
  items: Array<{
    barang_id: number;
    berat: number;
    tipe_harga: string;
    harga_manual: number;
    tipe_setoran: string;
  }>;
}

export interface TarikPayload {
  nasabah_id: number;
  jumlah_tarik: number;
  catatan_tarik: string;
  waktu: string;
}

export interface SaldoAdjustmentItem {
  id_adjustment: number;
  nasabah_id: number;
  petugas_id: number;
  bank_sampah_id: number;
  jenis_aksi: "TAMBAH" | "KURANG";
  nominal: string | number;
  saldo_lama: string | number;
  saldo_baru: string | number;
  alasan_edit: string | null;
  waktu: string;
  synced_at?: string | null;
  is_offline_sync?: boolean;
  nasabah?: {
    id_user: number;
    nama_lengkap: string;
    nickname?: string | null;
  } | null;
  petugas?: {
    id_user: number;
    nama_lengkap: string;
  } | null;
}


export interface TransaksiFilterState {
  search: string;
  tipe: "ALL" | "SETOR" | "TARIK" | string;
  startDate: string;
  endDate: string;
  nasabahId: string;
}

export interface TransaksiSubItem {
  nama_barang_snapshot?: string;
  berat?: number | string;
  harga_deal?: number | string;
  total_rp?: number | string;
  tipe_setoran?: string;
}

export interface TransaksiPersonRef {
  id_user?: number | string;
  nama_lengkap?: string;
  nickname?: string;
}

export interface TransaksiItem {
  id_setor?: string | number;
  group_id?: string | number;
  id_tarik?: string | number;
  jenis: "SETOR" | "TARIK" | string;
  status?: string;
  alasan_batal?: string | null;
  metode_bayar?: "TABUNG" | "JUAL_LANGSUNG" | string | null;
  waktu: string;
  synced_at?: string | null;
  is_offline_sync?: boolean;
  nama_nasabah?: string;
  no_rekening?: string;
  nasabah_id?: number | string;
  id_nasabah?: number | string;
  id_user?: number | string;
  nasabah?: TransaksiPersonRef;
  petugas?: TransaksiPersonRef;
  catatan_petugas?: string | null;
  catatan_tarik?: string | null;
  total_rp?: number;
  jumlah_tarik?: number;
  detail_items?: TransaksiSubItem[];
  subItems?: TransaksiSubItem[];
  totalGroupRp?: number;
  is_offline_pending?: boolean;
  lastError?: string;
  [key: string]: unknown;
}

export interface TransaksiListResponse {
  items: TransaksiItem[];
  pagination: {
    total: number;
    limit: number;
  };
}

export interface HargaLokalItem {
  barang_id: number;
  harga_lokal: number | string;
  updated_at?: string;
}

export interface HargaLokalQueryResult {
  masterData: BarangMaster[];
  hargaLokalData: HargaLokalItem[];
}
