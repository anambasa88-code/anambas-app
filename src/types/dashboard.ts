export type DashboardFilterMode = "DATE" | "MONTH";
export type DashboardGranularity = "day" | "week" | "month";

export interface DashboardFilterState {
  mode: DashboardFilterMode;
  startDate: string;
  endDate: string;
  startMonth: string;
  endMonth: string;
}

export interface GenderBreakdownItem {
  jumlah: number;
  persen: number;
}

export interface SampahTerkumpulItem {
  id_sampah?: number;
  nama_sampah: string;
  kategori_utama: string;
  total_berat?: number;
  total_kg?: number;
  total_rp?: number;
  total_transaksi?: number;
  frekuensi?: number;
}

export interface UnitPerformanceItem {
  id_unit: number;
  nama_unit: string;
  total_kg: number;
  total_rp: number;
  total_nasabah?: number;
  total_transaksi?: number;
}

export interface DashboardTrendItem {
  tanggal?: string;
  label?: string;
  total_kg: number;
  total_rp: number;
}

export interface DashboardGlobalStats {
  total_kg: number;
  total_rp: number;
  per_tipe: Record<string, number>;
  per_kategori: Record<string, number>;
  sampah_terkumpul: SampahTerkumpulItem[];
  total_nasabah: number;
  gender_breakdown: {
    LAKI_LAKI?: GenderBreakdownItem;
    PEREMPUAN?: GenderBreakdownItem;
    [key: string]: GenderBreakdownItem | undefined;
  };
  total_transaksi_setor: number;
  total_transaksi_tarik: number;
  transaksi_metode_bayar: Record<string, number>;
  perputaran_uang_per_metode: Record<string, number>;
  total_penarikan_rp: number;
  saldo_aktif: number;
}

export interface AdminDashboardResponse {
  global: DashboardGlobalStats;
  per_unit: UnitPerformanceItem[];
  trend: DashboardTrendItem[];
}

export interface ExportDashboardAdminHandle {
  generateExcel: () => Promise<void>;
  generatePDF: () => Promise<void>;
}

export interface ExportDashboardAdminProps {
  data: AdminDashboardResponse;
  filters?: Partial<DashboardFilterState>;
  activeTab?: string;
}
