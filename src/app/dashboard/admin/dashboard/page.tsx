"use client";

import { useState, useRef, useMemo } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw, FileSpreadsheet, WifiOff } from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import ExportDashboardAdmin from "@/components/admin/dashboard/ExportDashboardAdmin";
import DashboardStatsCard from "@/components/admin/dashboard/DashboardStatsCard";
import UnitPerformanceChart from "@/components/admin/dashboard/UnitPerformanceChart";
import FilterControls from "@/components/admin/dashboard/FilterControls";
import ExportButtons from "@/components/ExportButtons";
import GlobalSampahTable from "@/components/admin/dashboard/GlobalSampahTable";
import TrendChart from "@/components/admin/dashboard/TrendChart";
import MaterialAnalyticsChart from "@/components/admin/dashboard/MaterialAnalyticsChart";
import type { AdminDashboardResponse, DashboardFilterState, DashboardGranularity, ExportDashboardAdminHandle, } from "@/types/dashboard";


const INITIAL_FILTERS: DashboardFilterState = {
  mode: "DATE",
  startDate: "",
  endDate: "",
  startMonth: "",
  endMonth: "",
};

const INITIAL_DATA: AdminDashboardResponse = {
  global: {
    total_kg: 0,
    total_rp: 0,
    per_tipe: {},
    per_kategori: {},
    sampah_terkumpul: [],
    total_nasabah: 0,
    gender_breakdown: {},
    total_transaksi_setor: 0,
    total_transaksi_tarik: 0,
    transaksi_metode_bayar: {},
    perputaran_uang_per_metode: {},
    total_penarikan_rp: 0,
    saldo_aktif: 0,
  },
  per_unit: [],
  trend: [],
};

async function fetchAdminDashboard(
  filters: DashboardFilterState,
  granularity: DashboardGranularity,
  signal?: AbortSignal
): Promise<AdminDashboardResponse> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
  if (!token) {
    throw new Error("Token tidak ditemukan, silakan login ulang.");
  }

  const params = new URLSearchParams();
  params.append("granularity", granularity);

  if (filters.mode === "DATE") {
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);
  } else {
    if (filters.startMonth) {
      params.append("startDate", `${filters.startMonth}-01`);
    }
    if (filters.endMonth) {
      const [y, m] = filters.endMonth.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      params.append(
        "endDate",
        `${filters.endMonth}-${String(lastDay).padStart(2, "0")}`
      );
    }
  }

  const res = await fetch(`/api/users/admin/dashboard?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.message || "Gagal mengambil data dashboard");
  }

  const json = await res.json();
  const payload = json?.data ?? json;

  return {
    global: { ...INITIAL_DATA.global, ...(payload?.global || {}) },
    per_unit: Array.isArray(payload?.per_unit) ? payload.per_unit : [],
    trend: Array.isArray(payload?.trend) ? payload.trend : [],
  };
}

export default function AdminDashboard() {
  const exportRef = useRef<ExportDashboardAdminHandle | null>(null);

  const { isOnline, canMutateOnline } = useNetwork();
  const onlineReady = canMutateOnline ?? isOnline;

  const [activeTab, setActiveTab] = useState<string>("SEMUA");
  const [granularity, setGranularity] = useState<DashboardGranularity>("day");
  const [filters, setFilters] = useState<DashboardFilterState>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<DashboardFilterState>(INITIAL_FILTERS);

  const {
    data = INITIAL_DATA,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<AdminDashboardResponse>({
    queryKey: ["admin-dashboard", appliedFilters, granularity],
    queryFn: ({ signal }) =>
      fetchAdminDashboard(appliedFilters, granularity, signal),
    networkMode: "offlineFirst",
    staleTime: 60_000,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });

  const allGlobalSampah = useMemo(
    () =>
      Array.isArray(data.global?.sampah_terkumpul)
        ? data.global.sampah_terkumpul
        : [],
    [data.global?.sampah_terkumpul]
  );

  const filteredGlobalSampah = useMemo(
    () =>
      allGlobalSampah.filter(
        (item) => activeTab === "SEMUA" || item.kategori_utama === activeTab
      ),
    [allGlobalSampah, activeTab]
  );

  const handleGranularityChange = (newGranularity: DashboardGranularity) => {
    setGranularity(newGranularity);
  };

  const handleFilter = () => {
    if (filters.mode === "DATE") {
      if (
        filters.startDate &&
        filters.endDate &&
        filters.startDate > filters.endDate
      ) {
        toast.error("Tanggal selesai tidak boleh sebelum tanggal mulai.");
        return;
      }
    } else {
      if (
        filters.startMonth &&
        filters.endMonth &&
        filters.startMonth > filters.endMonth
      ) {
        toast.error("Bulan selesai tidak boleh sebelum bulan mulai.");
        return;
      }
    }

    const hasInput =
      filters.mode === "DATE"
        ? Boolean(filters.startDate || filters.endDate)
        : Boolean(filters.startMonth || filters.endMonth);

    if (!hasInput) {
      toast.info("Pilih periode terlebih dahulu untuk memfilter data.");
      return;
    }

    if (!onlineReady) {
      toast.warning("Sedang offline. Filter hanya berlaku pada cache tersimpan.");
    }

    setAppliedFilters({ ...filters });
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    toast.info("Filter diatur ulang");
  };

  const handleRefresh = async () => {
    if (!onlineReady) {
      toast.warning("Tidak dapat memuat ulang data server saat offline.");
      return;
    }
    const res = await refetch();
    if (!res.error) {
      toast.success("Data berhasil diperbarui");
    } else {
      toast.error(
        res.error instanceof Error ? res.error.message : "Gagal memuat data"
      );
    }
  };

  const formatRupiah = (num: number | string) => {
    const value = Number(num) || 0;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const { global, per_unit, trend = [] } = data;
  const isInitialSkeleton =
    isLoading && !data.global.total_nasabah && trend.length === 0;

  if (isInitialSkeleton) {
    return (
      <div className="p-5 md:p-6 w-full">
        <div className="animate-pulse space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-6 w-48 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-64 rounded bg-slate-200/70 dark:bg-slate-800/70" />
            </div>
            <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-14 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
              />
            ))}
          </div>
          <div className="h-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Ringkasan Eksekutif
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold tabular-nums bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 rounded-full">
              {per_unit.length} Unit Aktif
            </span>
            {!onlineReady && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/50 rounded-full">
                <WifiOff className="w-3 h-3" />
                Mode Cache Offline
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Monitoring performa operasional, tren pertumbuhan, dan perputaran
            saldo seluruh unit
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={!onlineReady ? "opacity-50 pointer-events-none" : ""}
            title={!onlineReady ? "Export membutuhkan koneksi server" : undefined}
          >
            <ExportButtons exportRef={exportRef} />
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isFetching || !onlineReady}
            title={
              !onlineReady
                ? "Muat ulang tidak tersedia saat offline"
                : "Muat ulang data"
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 shadow-2xs">
        <FilterControls
          filters={filters}
          setFilters={setFilters}
          handleFilter={handleFilter}
          handleReset={handleReset}
          loading={isFetching}
        />
      </div>

      {/* Stats Cards */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity duration-200 ${isFetching ? "opacity-60 pointer-events-none" : "opacity-100"
          }`}
      >
        <DashboardStatsCard
          type="nasabah"
          global={global}
          formatRupiah={formatRupiah}
        />
        <DashboardStatsCard
          type="sampah"
          global={global}
          formatRupiah={formatRupiah}
        />
        <DashboardStatsCard
          type="transaksi"
          global={global}
          formatRupiah={formatRupiah}
        />
        <DashboardStatsCard
          type="keuangan"
          global={global}
          formatRupiah={formatRupiah}
        />
      </div>

      {/* Trend Chart SaaS */}
      <TrendChart
        trendData={trend}
        granularity={granularity}
        onGranularityChange={handleGranularityChange}
        loading={isFetching}
      />

      {/* Kontributor Utama Sampah */}
      <MaterialAnalyticsChart
        filteredGlobalSampah={allGlobalSampah}
        perKategori={global.per_kategori}
      />

      {/* Perbandingan Performa Unit */}
      <UnitPerformanceChart per_unit={per_unit} formatRupiah={formatRupiah} />

      {/* Global Sampah Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Rekapitulasi Sampah Global
              <span className="text-[11px] font-medium tabular-nums text-slate-400">
                ({filteredGlobalSampah.length} Jenis)
              </span>
            </h2>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Akumulasi berat dan frekuensi transaksi berdasarkan kategori
              sampah
            </p>
          </div>
        </div>

        <GlobalSampahTable
          filteredGlobalSampah={filteredGlobalSampah}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      </div>

      {/* Export Component (Hidden) */}
      <ExportDashboardAdmin
        ref={exportRef}
        data={data}
        filters={appliedFilters}
        activeTab={activeTab}
      />
    </div>
  );
}
