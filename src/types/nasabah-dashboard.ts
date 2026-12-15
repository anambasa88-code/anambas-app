export type KategoriSampahKey =
  | "PLASTIK"
  | "KERTAS"
  | "LOGAM"
  | "CAMPURAN"
  | "LAINNYA";

export interface NasabahPerTipe {
  COMMUNITY: number;
  OCEAN_DEBRIS: number;
}

export interface NasabahPerputaranMetode {
  TABUNG: number;
  JUAL_LANGSUNG: number;
}

export interface NasabahDashboardResponse {
  total_kg: number;
  total_rp: number;
  saldo_aktif: number;
  total_penarikan_rp: number;
  total_transaksi_setor: number;
  total_transaksi_tarik: number;
  per_tipe: NasabahPerTipe;
  perputaran_uang_per_metode: NasabahPerputaranMetode;
  per_kategori: Record<string, number>;
}

export interface KategoriChartEntry {
  kategori: string;
  berat: number;
  persentase: number;
  fill: string;
}

export interface DashboardStatsGridProps {
  saldoAktif: number;
  tabungRp: number;
  totalKg: number;
  totalTransaksiSetor: number;
  totalRp: number;
  jualLangsungRp: number;
  totalPenarikanRp: number;
  totalTransaksiTarik: number;
  formatRupiah: (num: number) => string;
  formatKg: (num: number) => string;
}

export interface SetoranTipeSectionProps {
  communityKg: number;
  oceanDebrisKg: number;
  totalKg: number;
  formatKg: (num: number) => string;
}

export interface KategoriChartSectionProps {
  kategoriEntries: KategoriChartEntry[];
  formatKg: (num: number) => string;
}
