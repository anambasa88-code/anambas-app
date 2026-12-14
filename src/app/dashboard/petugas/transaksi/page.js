"use client";

import { useState, useRef, useMemo } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw, Package } from "lucide-react";

import ExportButtons from "@/components/ExportButtons";
import ExportRiwayatTransaksi from "@/components/petugas/transaksi/ExportRiwayatTransaksi";
import DetailTransaksiModal from "@/components/petugas/transaksi/DetailTransaksiModal";
import TransaksiFilterPanel from "@/components/petugas/transaksi/TransaksiFilterPanel";
import TransaksiTable from "@/components/petugas/transaksi/TransaksiTable";
import CancelTransaksiModal from "@/components/petugas/transaksi/CancelTransaksiModal";

const DEFAULT_FILTERS = {
  search: "",
  tipe: "ALL",
  startDate: "",
  endDate: "",
  nasabahId: "",
};

const LIMIT = 20;

const formatRupiah = (amount) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function TransaksiPage() {
  const queryClient = useQueryClient();
  const exportRef = useRef(null);

  const [page, setPage] = useState(1);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);

  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [transactionToCancel, setTransactionToCancel] = useState(null);

  const unitName = useMemo(() => {
    if (typeof window === "undefined") return "BANK SAMPAH";
    try {
      const rawUser = localStorage.getItem("bs_user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        return (
          parsed?.unitName ||
          parsed?.nama_unit ||
          parsed?.bank_sampah?.nama_unit ||
          "BANK SAMPAH"
        );
      }
    } catch {
      // Abaikan jika JSON profil tidak tersedia
    }
    return "BANK SAMPAH";
  }, []);

  // ── Query Daftar Transaksi ─────────────────────────────────────────────────

  const {
    data: transaksiResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["petugas-transaksi-daftar", page, appliedFilters],
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
    queryFn: async ({ signal }) => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";

      const trimmedSearch = (appliedFilters.search || "").trim();

      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
        tipe: appliedFilters.tipe || "ALL",
        ...(trimmedSearch && { search: trimmedSearch }),
        ...(appliedFilters.startDate && {
          startDate: appliedFilters.startDate,
        }),
        ...(appliedFilters.endDate && { endDate: appliedFilters.endDate }),
        ...(appliedFilters.nasabahId && {
          nasabahId: appliedFilters.nasabahId,
        }),
      });

      const res = await fetch(`/api/transaksi/daftar?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Respons server tidak valid saat memuat transaksi.");
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal memuat riwayat transaksi");
      }

      const rawItems = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.data?.data)
            ? json.data.data
            : Array.isArray(json?.data?.items)
              ? json.data.items
              : [];

      const rawPagination = json?.pagination || json?.data?.pagination || {};
      const total =
        Number(
          rawPagination?.total ??
            rawPagination?.totalData ??
            json?.data?.total ?? // <-- Tambahkan ini (sesuai struktur { message: "OK", data: { data, total, page, limit } })
            json?.total ??
            rawItems.length,
        ) || 0;
      const limit =
        Number(
          rawPagination?.limit ??
            json?.data?.limit ?? // <-- Tambahkan ini juga
            json?.limit ??
            LIMIT,
        ) || LIMIT;

      return {
        items: rawItems,
        pagination: { total, limit },
      };
    },
  });

  const safeItems = Array.isArray(transaksiResponse?.items)
    ? transaksiResponse.items
    : [];
  const pagination = transaksiResponse?.pagination || {
    total: 0,
    limit: LIMIT,
  };

  // ── Mutasi Pembatalan Transaksi ────────────────────────────────────────────

  const cancelMutation = useMutation({
    mutationFn: async ({ item, alasan }) => {
      const token = localStorage.getItem("bs_token");
      const isSetor = item?.jenis === "SETOR";
      const endpoint = isSetor
        ? "/api/transaksi/cancel-setor"
        : "/api/transaksi/cancel-tarik";

      const payload = isSetor
        ? { id_setor: item.group_id || item.id_setor, alasan_batal: alasan }
        : { id_tarik: item.id_tarik, alasan_batal: alasan };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Gagal membatalkan transaksi");
      }
      return result;
    },
    onSuccess: () => {
      toast.success("Transaksi berhasil dibatalkan");
      setIsCancelModalOpen(false);
      setTransactionToCancel(null);
      queryClient.invalidateQueries({
        queryKey: ["petugas-transaksi-daftar"],
      });
    },
    onError: (error) => {
      const msg = error?.message || "Terjadi kesalahan pada server.";
      if (msg.includes("prisma") || msg.includes("invocation")) {
        toast.error(
          "Gagal memproses ke database. Format ID Transaksi tidak sesuai.",
        );
      } else {
        toast.error(msg);
      }
    },
  });

  // ── Handlers & Derived Data ────────────────────────────────────────────────

  const handleCancelTransaksi = (item) => {
    setTransactionToCancel(item);
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancel = (item, alasan) => {
    if (cancelMutation.isPending) return;
    cancelMutation.mutate({ item, alasan });
  };

  const handleDraftChange = (key, value) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFilters({
      ...draftFilters,
      search: (draftFilters.search || "").trim(),
    });
  };

  const handleResetFilters = () => {
    setPage(1);
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
  };

  const handleManualRefresh = async () => {
    const res = await refetch();
    if (res.isError) {
      toast.error(res.error?.message || "Gagal menyegarkan riwayat transaksi");
    } else {
      toast.success("Riwayat transaksi diperbarui");
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (appliedFilters.search) count += 1;
    if (appliedFilters.tipe && appliedFilters.tipe !== "ALL") count += 1;
    if (appliedFilters.startDate) count += 1;
    if (appliedFilters.endDate) count += 1;
    if (appliedFilters.nasabahId) count += 1;
    return count;
  }, [appliedFilters]);

  const finalDisplayData = useMemo(
    () =>
      safeItems.map((item) => ({
        ...item,
        subItems:
          item?.jenis === "SETOR" && Array.isArray(item?.detail_items)
            ? item.detail_items
            : [],
        totalGroupRp:
          item?.jenis === "SETOR"
            ? Number(item?.total_rp || 0)
            : Number(item?.jumlah_tarik || 0),
      })),
    [safeItems],
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-5 md:p-6 w-full space-y-4">
      {/* Komponen Export Tersembunyi */}
      <ExportRiwayatTransaksi
        ref={exportRef}
        data={finalDisplayData}
        filters={appliedFilters}
        unitName={unitName}
      />

      {/* Header Halaman */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
                Riwayat Transaksi
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                {pagination.total.toLocaleString("id-ID")} transaksi
              </span>
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums bg-sky-50/80 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border border-sky-200/80 dark:border-sky-800/60">
                  {activeFilterCount} filter aktif
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Pantau seluruh catatan transaksi setor dan tarik saldo di unit
              Anda.
            </p>
          </div>
        </div>

        {/* Toolbar Aksi menggunakan Shared ExportButtons */}
        <div className="flex items-center gap-2 flex-wrap">
          <ExportButtons exportRef={exportRef} />

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${
                isFetching ? "animate-spin text-emerald-600" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Toolbar Filter Satu Baris */}
      <TransaksiFilterPanel
        draftFilters={draftFilters}
        appliedFilters={appliedFilters}
        onDraftChange={handleDraftChange}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        isFetching={isFetching}
      />

      {/* Tabel Transaksi */}
      <TransaksiTable
        data={finalDisplayData}
        loading={isLoading}
        isFetching={isFetching}
        page={page}
        pagination={pagination}
        onPageChange={setPage}
        onOpenModal={(t) => {
          setSelectedGroup(t);
          setIsModalOpen(true);
        }}
        onCancelTransaksi={handleCancelTransaksi}
        formatRupiah={formatRupiah}
        formatDate={formatDate}
      />

      {/* Modal Detail Transaksi */}
      <DetailTransaksiModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        transaction={selectedGroup}
        formatRupiah={formatRupiah}
      />

      {/* Modal Pembatalan Transaksi */}
      <CancelTransaksiModal
        isOpen={isCancelModalOpen}
        onClose={() => {
          if (cancelMutation.isPending) return;
          setIsCancelModalOpen(false);
          setTransactionToCancel(null);
        }}
        onConfirm={handleConfirmCancel}
        transaction={transactionToCancel}
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
