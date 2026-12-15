"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { History, ArrowUpRight, RefreshCw, WifiOff } from "lucide-react";

import { useNetwork } from "@/context/NetworkContext";
import type {
  KategoriChartEntry,
  KategoriSampahKey,
  NasabahDashboardResponse,
} from "@/types/nasabah-dashboard";

import DashboardStatsGrid from "@/components/nasabah/dashboard/DashboardStatsGrid";
import SetoranTipeSection from "@/components/nasabah/dashboard/SetoranTipeSection";
import KategoriChartSection from "@/components/nasabah/dashboard/KategoriChartSection";

const CATEGORY_COLORS: Record<KategoriSampahKey, string> = {
  PLASTIK: "#0ea5e9",
  KERTAS: "#10b981",
  LOGAM: "#475569",
  CAMPURAN: "#6366f1",
  LAINNYA: "#94a3b8",
};

const getCategoryColor = (kategori: string): string => {
  if (!kategori) return CATEGORY_COLORS.LAINNYA;
  const key = String(kategori).toUpperCase().trim() as KategoriSampahKey;
  return CATEGORY_COLORS[key] || CATEGORY_COLORS.LAINNYA;
};

const formatRupiah = (num: number): string => {
  const safeNum = Number(num) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safeNum);
};

const formatKg = (num: number): string => {
  const safeNum = Number(num) || 0;
  return `${safeNum.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} kg`;
};

async function fetchNasabahDashboard({
  signal,
}: {
  signal?: AbortSignal;
}): Promise<NasabahDashboardResponse> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;

  if (!token) {
    toast.error("Token tidak ditemukan, silakan login ulang");
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Token tidak ditemukan");
  }

  const res = await fetch("/api/users/nasabah/dashboard", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    if (res.status === 401) {
      toast.error("Sesi berakhir, silakan login ulang");
      if (typeof window !== "undefined") {
        localStorage.clear();
        window.location.href = "/login";
      }
      throw new Error("Sesi berakhir");
    }
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.message || "Gagal mengambil data dashboard");
  }

  return res.json();
}

export default function NasabahDashboardPage() {
  const { canMutateOnline, reportNetworkSuccess, reportNetworkFailure } =
    useNetwork();

  const {
    data: rawData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery<NasabahDashboardResponse>({
    queryKey: ["nasabah-dashboard"],
    queryFn: async ({ signal }) => {
      try {
        const result = await fetchNasabahDashboard({ signal });
        reportNetworkSuccess();
        return result;
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          reportNetworkFailure();
        }
        throw err;
      }
    },
    networkMode: "offlineFirst",
    staleTime: 60 * 1000,
    retry: 1,
  });

  const data: Partial<NasabahDashboardResponse> =
    rawData && typeof rawData === "object" ? rawData : {};

  const totalKg = Number(data.total_kg) || 0;
  const totalRp = Number(data.total_rp) || 0;
  const saldoAktif = Number(data.saldo_aktif) || 0;
  const totalPenarikanRp = Number(data.total_penarikan_rp) || 0;
  const totalTransaksiSetor = Number(data.total_transaksi_setor) || 0;
  const totalTransaksiTarik = Number(data.total_transaksi_tarik) || 0;

  const perTipe =
    data.per_tipe && typeof data.per_tipe === "object"
      ? data.per_tipe
      : { COMMUNITY: 0, OCEAN_DEBRIS: 0 };
  const communityKg = Number(perTipe.COMMUNITY) || 0;
  const oceanDebrisKg = Number(perTipe.OCEAN_DEBRIS) || 0;

  const metodeBayarObj =
    data.perputaran_uang_per_metode &&
    typeof data.perputaran_uang_per_metode === "object"
      ? data.perputaran_uang_per_metode
      : { TABUNG: 0, JUAL_LANGSUNG: 0 };
  const tabungRp = Number(metodeBayarObj.TABUNG) || 0;
  const jualLangsungRp = Number(metodeBayarObj.JUAL_LANGSUNG) || 0;

  const perKategoriObj =
    data.per_kategori && typeof data.per_kategori === "object"
      ? data.per_kategori
      : {};

  const kategoriEntries: KategoriChartEntry[] = Object.entries(perKategoriObj)
    .map(([kategori, berat]) => ({
      kategori,
      berat: Number(berat) || 0,
      persentase: totalKg > 0 ? ((Number(berat) || 0) / totalKg) * 100 : 0,
      fill: getCategoryColor(kategori),
    }))
    .filter((item) => item.berat > 0)
    .sort((a, b) => b.berat - a.berat);

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Dashboard Nasabah
            </h1>
            {!canMutateOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/40 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                <WifiOff className="w-3 h-3" />
                <span>Mode Cache Offline</span>
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Ringkasan saldo tabungan, berat terkumpul, dan kontribusi kategori sampah Anda
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching || !canMutateOnline}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span>{isFetching ? "Memuat..." : "Refresh"}</span>
          </button>

          <Link
            href="/dashboard/nasabah/riwayat"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-[12px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/50 transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat Transaksi</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Error Banner (hanya tampil jika tidak ada data cache atau saat online) */}
      {isError && canMutateOnline && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between gap-4">
          <p className="text-[12px] text-rose-700 dark:text-rose-300">
            {error?.message || "Terjadi kesalahan saat memuat data dashboard."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Skeleton Loading State */}
      {isLoading ? (
        <div className="space-y-5 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-[118px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-5"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-[132px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-5"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 h-[320px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-5" />
            <div className="h-[320px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-5" />
          </div>
        </div>
      ) : (
        <>
          <DashboardStatsGrid
            saldoAktif={saldoAktif}
            tabungRp={tabungRp}
            totalKg={totalKg}
            totalTransaksiSetor={totalTransaksiSetor}
            totalRp={totalRp}
            jualLangsungRp={jualLangsungRp}
            totalPenarikanRp={totalPenarikanRp}
            totalTransaksiTarik={totalTransaksiTarik}
            formatRupiah={formatRupiah}
            formatKg={formatKg}
          />

          <SetoranTipeSection
            communityKg={communityKg}
            oceanDebrisKg={oceanDebrisKg}
            totalKg={totalKg}
            formatKg={formatKg}
          />

          <KategoriChartSection
            kategoriEntries={kategoriEntries}
            formatKg={formatKg}
          />
        </>
      )}
    </div>
  );
}
