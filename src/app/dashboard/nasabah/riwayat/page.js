"use client";

import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";

import RiwayatSummaryGrid from "@/components/nasabah/riwayat/RiwayatSummaryGrid";
import RiwayatTableSection from "@/components/nasabah/riwayat/RiwayatTableSection";
import TransactionDetailModal from "@/components/nasabah/riwayat/TransactionDetailModal";

const formatRupiah = (num) => {
  const safeNum = Number(num) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safeNum);
};

const formatKg = (num) => {
  const safeNum = Number(num) || 0;
  return `${safeNum.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} kg`;
};

const formatDate = (dateString) => {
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

function getAuthToken() {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
  if (!token) {
    toast.error("Token tidak ditemukan, silakan login ulang");
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Token tidak ditemukan");
  }
  return token;
}

function handleUnauthorized() {
  toast.error("Sesi berakhir, silakan login ulang");
  if (typeof window !== "undefined") {
    localStorage.clear();
    window.location.href = "/login";
  }
  throw new Error("Sesi berakhir");
}

async function fetchRiwayatList({ queryKey, signal }) {
  const [, filter, page] = queryKey;
  const token = getAuthToken();

  const res = await fetch(
    `/api/users/nasabah/riwayat?type=${filter}&page=${page}&limit=20`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    }
  );

  if (!res.ok) {
    if (res.status === 401) handleUnauthorized();
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.message || "Gagal memuat riwayat transaksi");
  }

  return res.json();
}

async function fetchDashboardSummary({ signal }) {
  const token = getAuthToken();

  const res = await fetch("/api/users/nasabah/dashboard", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    if (res.status === 401) handleUnauthorized();
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.message || "Gagal memuat ringkasan saldo");
  }

  return res.json();
}

export default function RiwayatNasabahPage() {
  const [filter, setFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const {
    data: riwayatJson,
    isLoading: isLoadingRiwayat,
    isFetching: isFetchingRiwayat,
    isError: isErrorRiwayat,
    error: errorRiwayat,
    refetch: refetchRiwayat,
  } = useQuery({
    queryKey: ["nasabah-riwayat", filter, page],
    queryFn: fetchRiwayatList,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  // Menggunakan queryKey yang sama dengan Dashboard agar berbagi cache & hemat serverless
  const {
    data: dashboardJson,
    isLoading: isLoadingSummary,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ["nasabah-dashboard"],
    queryFn: fetchDashboardSummary,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const listData = Array.isArray(riwayatJson?.data) ? riwayatJson.data : [];
  const pagination =
    riwayatJson?.pagination && typeof riwayatJson.pagination === "object"
      ? riwayatJson.pagination
      : { page: 1, limit: 20, total: 0, totalPages: 1 };

  const dash =
    dashboardJson && typeof dashboardJson === "object" ? dashboardJson : {};

  const summary = {
    totalSetor: dash.total_transaksi_setor || 0,
    totalTarik: dash.total_transaksi_tarik || 0,
    saldoAktif: dash.saldo_aktif || 0,
    totalBeratSampah: dash.total_kg || 0,
    beratPerKategori: dash.per_kategori || {},
  };

  const handleFilterChange = (nextFilter) => {
    setFilter(nextFilter);
    setPage(1);
  };

  const handleRefresh = () => {
    refetchRiwayat();
    refetchSummary();
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
            Riwayat Transaksi
          </h1>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Klik pada baris transaksi untuk melihat rincian item dan status mutasi
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isFetchingRiwayat}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors disabled:opacity-50 w-fit"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isFetchingRiwayat ? "animate-spin" : ""}`}
          />
          <span>{isFetchingRiwayat ? "Memuat..." : "Refresh"}</span>
        </button>
      </div>

      {/* Ringkasan KPI Ringkas */}
      {isLoadingSummary ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[74px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        <RiwayatSummaryGrid
          summary={summary}
          formatRupiah={formatRupiah}
          formatKg={formatKg}
        />
      )}

      {/* Filter Segmented Control */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900">
          {[
            { value: "SEMUA", label: "Semua" },
            { value: "SETOR", label: "Setor" },
            { value: "TARIK", label: "Tarik" },
          ].map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleFilterChange(tab.value)}
                className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                  active
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Banner */}
      {isErrorRiwayat && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between gap-4">
          <p className="text-[12px] text-rose-700 dark:text-rose-300">
            {errorRiwayat?.message || "Gagal memuat data riwayat transaksi."}
          </p>
          <button
            type="button"
            onClick={() => refetchRiwayat()}
            className="px-3 py-1 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Tabel Riwayat */}
      <RiwayatTableSection
        data={listData}
        isLoading={isLoadingRiwayat}
        isFetching={isFetchingRiwayat}
        pagination={pagination}
        onPageChange={setPage}
        onSelectTransaction={setSelectedTransaction}
        formatRupiah={formatRupiah}
        formatDate={formatDate}
        formatKg={formatKg}
      />

      {/* Modal Detail Transaksi */}
      <TransactionDetailModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
        formatRupiah={formatRupiah}
        formatDate={formatDate}
        formatKg={formatKg}
      />
    </div>
  );
}