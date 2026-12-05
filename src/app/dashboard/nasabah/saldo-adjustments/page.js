"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw, ArrowUpRight, ArrowDownLeft, FileText } from "lucide-react";

import AdjustmentTableSection from "@/components/nasabah/adjustments/AdjustmentTableSection";
import AdjustmentDetailModal from "@/components/nasabah/adjustments/AdjustmentDetailModal";

const formatRupiah = (value) => {
  const safeNum = Number(value) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safeNum);
};

const formatTanggal = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

async function fetchMyAdjustments({ signal }) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;

  if (!token) {
    toast.error("Sesi berakhir, silakan login ulang");
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Token tidak ditemukan");
  }

  const res = await fetch("/api/users/nasabah/adjustments", {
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
    const result = await res.json().catch(() => ({}));
    throw new Error(result?.error || result?.message || "Gagal mengambil data");
  }

  return res.json();
}

export default function KoreksiSaldoNasabahPage() {
  const [selectedAdjustment, setSelectedAdjustment] = useState(null);

  const {
    data: result,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["nasabah-adjustments"],
    queryFn: fetchMyAdjustments,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const adjustments = Array.isArray(result?.data) ? result.data : [];

  const totalPenambahan = adjustments
    .filter((item) => item.jenis_aksi === "TAMBAH")
    .reduce((acc, item) => acc + (Number(item.nominal) || 0), 0);

  const totalPengurangan = adjustments
    .filter((item) => item.jenis_aksi !== "TAMBAH")
    .reduce((acc, item) => acc + (Number(item.nominal) || 0), 0);

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
            Log Koreksi & Penyesuaian Saldo
          </h1>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Riwayat penyesuaian nominal saldo manual oleh petugas unit bank sampah. Klik baris untuk detail.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors disabled:opacity-50 w-fit"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          <span>{isFetching ? "Memuat..." : "Refresh"}</span>
        </button>
      </div>

      {/* Ringkasan Ringkas 3 Kartu */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[74px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Catatan Log
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
                {adjustments.length.toLocaleString("id-ID")}x koreksi
              </p>
            </div>
            <span className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
              <FileText className="w-4 h-4" />
            </span>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Penambahan
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight">
                +{formatRupiah(totalPenambahan)}
              </p>
            </div>
            <span className="w-8 h-8 rounded-lg border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Pengurangan
              </p>
              <p className="mt-1 text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums tracking-tight">
                -{formatRupiah(totalPengurangan)}
              </p>
            </div>
            <span className="w-8 h-8 rounded-lg border border-rose-200/80 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/40 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {isError && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between gap-4">
          <p className="text-[12px] text-rose-700 dark:text-rose-300">
            {error?.message || "Gagal memuat log koreksi saldo."}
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

      {/* Tabel Log Koreksi */}
      <AdjustmentTableSection
        data={adjustments}
        isLoading={isLoading}
        isFetching={isFetching}
        onSelectAdjustment={setSelectedAdjustment}
        formatRupiah={formatRupiah}
        formatTanggal={formatTanggal}
      />

      {/* Modal Detail Koreksi */}
      <AdjustmentDetailModal
        adjustment={selectedAdjustment}
        onClose={() => setSelectedAdjustment(null)}
        formatRupiah={formatRupiah}
        formatTanggal={formatTanggal}
      />
    </div>
  );
}   