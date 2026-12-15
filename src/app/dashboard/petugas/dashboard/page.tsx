"use client";

import { useState, useRef, useMemo } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import ExportButtons from "@/components/ExportButtons";
import ExportDashboardPetugas, {
  type ExportDashboardHandle,
} from "@/components/petugas/dashboard/ExportDashboardPetugas";
import FilterSection from "@/components/petugas/dashboard/FilterSection";
import StatsGrid from "@/components/petugas/dashboard/StatsGrid";
import SampahTable from "@/components/petugas/dashboard/SampahTable";
import TipeSetoranCards from "@/components/petugas/dashboard/TipeSetoranCards";
import { RefreshCw, FileSpreadsheet, Calendar, WifiOff } from "lucide-react";
import { saveMasterData, STORE_HARGA } from "@/lib/offlineQueue";
import { useNetwork } from "@/context/NetworkContext";
import type { BarangMaster } from "@/types/transaksi";

interface SampahTerkumpulItem {
  id_barang?: number;
  barang_id?: number;
  id?: number;
  nama_sampah?: string;
  nama_barang?: string;
  kategori_utama: string;
  total_berat?: number;
  total_rp?: number;
  jumlah_transaksi?: number;
}

interface DashboardPetugasData {
  unit_name: string;
  total_kg: number;
  total_rp: number;
  per_tipe: Record<string, number>;
  per_kategori: Record<string, number>;
  total_nasabah: number;
  gender_breakdown: {
    LAKI_LAKI?: { jumlah?: number; persen?: number };
    PEREMPUAN?: { jumlah?: number; persen?: number };
  };
  total_transaksi_setor: number;
  total_transaksi_tarik: number;
  transaksi_metode_bayar: Record<string, number>;
  total_penarikan_rp: number;
  saldo_aktif: number;
  perputaran_uang_per_metode: Record<string, number>;
  sampah_terkumpul: SampahTerkumpulItem[];
  _fromCache?: boolean;
}

const INITIAL_DATA: DashboardPetugasData = {
  unit_name: "BANK SAMPAH",
  total_kg: 0,
  total_rp: 0,
  per_tipe: {},
  per_kategori: {},
  total_nasabah: 0,
  gender_breakdown: {},
  total_transaksi_setor: 0,
  total_transaksi_tarik: 0,
  transaksi_metode_bayar: {},
  total_penarikan_rp: 0,
  saldo_aktif: 0,
  perputaran_uang_per_metode: {},
  sampah_terkumpul: [],
};

const CACHE_KEY = "cache_dashboard_petugas";

function getMonthDateRange(sMonth: string, eMonth: string) {
  const [sy, sm] = sMonth.split("-").map(Number);
  const [ey, em] = eMonth.split("-").map(Number);
  const lastDay = new Date(ey, em, 0).getDate();
  return {
    sDate: `${sy}-${String(sm).padStart(2, "0")}-01`,
    eDate: `${ey}-${String(em).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
  };
}

export default function PetugasDashboard() {
  const exportRef = useRef<ExportDashboardHandle | null>(null);
  const { isOffline, reportNetworkSuccess, reportNetworkFailure } =
    useNetwork();

  // State input filter sementara
  const [filterMode, setFilterMode] = useState<"range" | "month">("range");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startMonth, setStartMonth] = useState("");
  const [endMonth, setEndMonth] = useState("");
  const [activeTab, setActiveTab] = useState("SEMUA");

  // State filter aktif yang masuk ke queryKey (sinkron dengan Refresh & Export)
  const [appliedPeriod, setAppliedPeriod] = useState({
    startDate: "",
    endDate: "",
  });

  const isDateInvalid =
    filterMode === "range"
      ? Boolean(startDate && endDate && startDate > endDate)
      : Boolean(startMonth && endMonth && startMonth > endMonth);

  const {
    data = INITIAL_DATA,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery<DashboardPetugasData, Error>({
    queryKey: ["petugas-dashboard", appliedPeriod],
    networkMode: "offlineFirst",
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: (failureCount, err) => {
      if (
        err?.message?.includes("offline") ||
        err?.message?.includes("Sesi login")
      ) {
        return false;
      }
      return failureCount < 1;
    },
    queryFn: async ({ signal }) => {
      const { startDate: sDate, endDate: eDate } = appliedPeriod;
      const isUnfiltered = !sDate && !eDate;

      const readCachedDashboard = (): DashboardPetugasData | null => {
        if (typeof window === "undefined") return null;
        const cachedRaw = localStorage.getItem(CACHE_KEY);
        if (!cachedRaw) return null;
        return { ...INITIAL_DATA, ...JSON.parse(cachedRaw), _fromCache: true };
      };

      // Penanganan Mode Offline
      if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        if (!isUnfiltered) {
          throw new Error("Tidak dapat memfilter tanggal dalam mode offline.");
        }
        const cached = readCachedDashboard();
        if (cached) return cached;
        throw new Error("Dashboard offline tidak memiliki data cache.");
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
      if (!token) {
        throw new Error("Sesi login tidak ditemukan, silakan login ulang.");
      }

      const params = new URLSearchParams();
      if (sDate) params.append("startDate", sDate);
      if (eDate) params.append("endDate", eDate);

      const qs = params.toString();
      const url = `/api/users/petugas/dashboard${qs ? `?${qs}` : ""}`;
      const start = performance.now();

      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody?.message || "Gagal mengambil data dashboard");
        }

        reportNetworkSuccess(performance.now() - start);
        const json = await res.json();
        const sampahList: SampahTerkumpulItem[] = Array.isArray(
          json?.sampah_terkumpul,
        )
          ? json.sampah_terkumpul
          : [];

        const normalized: DashboardPetugasData = {
          ...INITIAL_DATA,
          ...json,
          unit_name: json?.unit_name || json?.unitName || "BANK SAMPAH",
          sampah_terkumpul: sampahList,
          _fromCache: false,
        };

        // Simpan snapshot dashboard & sinkronkan katalog harga lengkap ke IndexedDB (STORE_HARGA)
        if (isUnfiltered && typeof window !== "undefined") {
          localStorage.setItem(CACHE_KEY, JSON.stringify(normalized));

          // Ambil katalog lengkap dari master-sampah agar item yang belum pernah disetor tetap tersedia offline
          fetch("/api/master-data/master-sampah", {
            headers: { Authorization: `Bearer ${token}` },
            signal,
          })
            .then((r) => (r.ok ? r.json() : null))
            .then(async (masterJson) => {
              const rawMaster =
                masterJson?.data?.data ?? masterJson?.data ?? [];
              if (Array.isArray(rawMaster) && rawMaster.length > 0) {
                const validMaster = (rawMaster as BarangMaster[]).filter(
                  (item) => Number(item.id_barang) > 0,
                );
                await saveMasterData(STORE_HARGA, validMaster);
              }
            })
            .catch(() => {
              // Silent fallback: cache master harga tidak menghalangi render dashboard utama
            });
        }

        return normalized;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        if (err instanceof TypeError) {
          reportNetworkFailure();
        }

        if (isUnfiltered) {
          const cached = readCachedDashboard();
          if (cached) return cached;
        }
        throw err;
      }
    },
  });

  const unitName = data?.unit_name || "BANK SAMPAH";
  const sampahTerkumpul = Array.isArray(data?.sampah_terkumpul)
    ? data.sampah_terkumpul
    : [];

  const filteredSampah = useMemo(() => {
    return sampahTerkumpul.filter(
      (item) => activeTab === "SEMUA" || item.kategori_utama === activeTab,
    );
  }, [sampahTerkumpul, activeTab]);

  const handleModeChange = (newMode: "range" | "month") => {
    setFilterMode(newMode);
    if (newMode === "range") {
      setStartMonth("");
      setEndMonth("");
    } else {
      setStartDate("");
      setEndDate("");
    }
  };

  const handleApplyFilter = () => {
    if (isOffline) {
      toast.error("Filter periode membutuhkan koneksi internet.");
      return;
    }
    if (filterMode === "month") {
      if (!startMonth || !endMonth) {
        toast.error("Pilih bulan mulai dan bulan akhir terlebih dahulu!");
        return;
      }
      if (startMonth > endMonth) {
        toast.error("Bulan selesai tidak boleh sebelum bulan mulai!");
        return;
      }
      const { sDate, eDate } = getMonthDateRange(startMonth, endMonth);
      setAppliedPeriod({ startDate: sDate, endDate: eDate });
      toast.success("Filter periode diterapkan");
    } else {
      if (!startDate && !endDate) {
        toast.info("Pilih minimal satu tanggal untuk memfilter data.");
        return;
      }
      if (startDate && endDate && startDate > endDate) {
        toast.error("Tanggal selesai tidak boleh sebelum tanggal mulai!");
        return;
      }
      setAppliedPeriod({ startDate, endDate });
      toast.success("Filter tanggal diterapkan");
    }
  };

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setStartMonth("");
    setEndMonth("");
    setAppliedPeriod({ startDate: "", endDate: "" });
    toast.info("Filter diatur ulang");
  };

  const handleRefresh = async () => {
    if (isOffline) {
      toast.info("Sedang offline. Menampilkan data cache terakhir.");
      return;
    }
    const res = await refetch();
    if (res.isSuccess) {
      toast.success(
        res.data?._fromCache
          ? "Menampilkan data cache offline terakhir"
          : "Data berhasil diperbarui",
      );
    } else if (res.isError) {
      toast.error(res.error?.message || "Gagal memperbarui data");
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

  const hasActiveFilter = Boolean(
    appliedPeriod.startDate || appliedPeriod.endDate,
  );

  // Skeleton Loading presisi hanya pada initial load pertama kali
  if (isLoading) {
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
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Ringkasan Operasional
            </h1>
            <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/50 rounded-full">
              {unitName}
            </span>
            {(data?._fromCache || isOffline) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/50 rounded-full">
                <WifiOff className="w-3 h-3" />
                Mode Cache
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Monitoring penerimaan sampah, aktivitas nasabah, dan perputaran
            saldo unit
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButtons exportRef={exportRef} />
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isFetching || isOffline}
            title="Muat ulang data"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-2xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 shadow-2xs space-y-2.5">
        <FilterSection
          filterMode={filterMode}
          setFilterMode={handleModeChange}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          startMonth={startMonth}
          setStartMonth={setStartMonth}
          endMonth={endMonth}
          setEndMonth={setEndMonth}
          isDateInvalid={isDateInvalid}
          loading={isFetching || isOffline}
          onSearch={handleApplyFilter}
          onReset={resetFilter}
        />

        {hasActiveFilter && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Periode aktif:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {appliedPeriod.startDate || "Awal"} s/d{" "}
              {appliedPeriod.endDate || "Sekarang"}
            </span>
          </div>
        )}
      </div>

      {/* Banner Error jika fetch gagal dan tidak ada fallback */}
      {isError && (
        <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-3 text-[12px] text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{error?.message || "Terjadi kesalahan saat memuat data."}</span>
          {!isOffline && (
            <button
              type="button"
              onClick={handleRefresh}
              className="px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-[11px] font-medium hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {/* Stats Cards */}
      <div
        className={`transition-opacity duration-200 ${
          isFetching ? "opacity-60 pointer-events-none" : "opacity-100"
        }`}
      >
        <StatsGrid data={data} formatRupiah={formatRupiah} />
      </div>

      {/* Analitik Distribusi Berat (Sumber Setoran & Kategori Sampah) */}
      <div
        className={`transition-opacity duration-200 ${
          isFetching ? "opacity-60 pointer-events-none" : "opacity-100"
        }`}
      >
        <TipeSetoranCards
          per_tipe={data.per_tipe}
          per_kategori={data.per_kategori}
          sampah_terkumpul={sampahTerkumpul}
          total_kg={data.total_kg}
        />
      </div>

      {/* Rekapitulasi Sampah Unit */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Rekapitulasi Sampah Unit
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                ({filteredSampah.length} Jenis)
              </span>
            </h2>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Akumulasi berat dan frekuensi transaksi berdasarkan kategori
              sampah
            </p>
          </div>
        </div>

        <SampahTable
          data={sampahTerkumpul}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      </div>

      {/* Export Component (Hidden) */}
      <ExportDashboardPetugas
        ref={exportRef}
        data={data}
        startDate={appliedPeriod.startDate}
        endDate={appliedPeriod.endDate}
        category={activeTab}
        unitName={unitName}
      />
    </div>
  );
}
