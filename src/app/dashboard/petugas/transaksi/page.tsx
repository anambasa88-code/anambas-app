"use client";

import { useState, useRef, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData, } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw, Package, WifiOff } from "lucide-react";
import type { TransaksiFilterState, TransaksiItem, TransaksiListResponse, } from "@/types/transaksi";
import { useNetwork } from "@/context/NetworkContext";
import { getPendingTransactions } from "@/lib/offlineQueue";
import ExportButtons from "@/components/ExportButtons";
import ExportRiwayatTransaksi from "@/components/petugas/transaksi/ExportRiwayatTransaksi";
import DetailTransaksiModal from "@/components/petugas/transaksi/DetailTransaksiModal";
import TransaksiFilterPanel from "@/components/petugas/transaksi/TransaksiFilterPanel";
import TransaksiTable from "@/components/petugas/transaksi/TransaksiTable";
import CancelTransaksiModal from "@/components/petugas/transaksi/CancelTransaksiModal";

const DEFAULT_FILTERS: TransaksiFilterState = {
  search: "",
  tipe: "ALL",
  startDate: "",
  endDate: "",
  nasabahId: "",
};

const LIMIT = 20;

const formatRupiah = (amount: number | string | null | undefined): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(amount) || 0);

// Wrapper kompatibel TypeScript untuk komponen JS dengan signature props dinamis
const ExportRiwayatTransaksiView = ExportRiwayatTransaksi as React.ComponentType<
  Record<string, unknown> & { ref?: React.Ref<HTMLDivElement> }
>;

export default function TransaksiPage() {
  const queryClient = useQueryClient();
  const { canMutateOnline } = useNetwork();
  const exportRef = useRef<HTMLDivElement>(null);

  const [page, setPage] = useState<number>(1);
  const [draftFilters, setDraftFilters] =
    useState<TransaksiFilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<TransaksiFilterState>(DEFAULT_FILTERS);

  const [selectedGroup, setSelectedGroup] = useState<TransaksiItem | null>(
    null,
  );
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);
  const [transactionToCancel, setTransactionToCancel] =
    useState<TransaksiItem | null>(null);

  const unitName = useMemo<string>(() => {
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

  // ── Query Antrean Offline Lokal (Pending Sync) ─────────────────────────────
  const { data: pendingOfflineItems = [] } = useQuery<TransaksiItem[]>({
    queryKey: ["offline-queue-transaksi"],
    staleTime: 1000 * 10,
    queryFn: async () => {
      try {
        const queue = await getPendingTransactions();
        if (!Array.isArray(queue)) return [];

        return queue
          .filter((q) => q.type === "SETOR" || q.type === "TARIK")
          .map((q) => {
            const payload = (q.payload || {}) as Record<string, unknown>;
            const isSetor = q.type === "SETOR";
            const nasabahObj = (payload.nasabah || {}) as Record<
              string,
              unknown
            >;

            return {
              id_setor: isSetor ? q.localId : undefined,
              group_id: isSetor ? q.localId : undefined,
              id_tarik: !isSetor ? q.localId : undefined,
              jenis: q.type,
              waktu:
                (payload.waktu as string) ||
                q.timestamp ||
                new Date().toISOString(),
              nama_nasabah:
                (payload.nama_nasabah as string) ||
                (nasabahObj.nama as string) ||
                "Nasabah (Menunggu Sync)",
              no_rekening:
                (payload.no_rekening as string) ||
                (nasabahObj.no_rekening as string) ||
                "-",
              total_rp: isSetor ? Number(payload.total_rp || 0) : 0,
              jumlah_tarik: !isSetor ? Number(payload.jumlah_tarik || 0) : 0,
              detail_items:
                isSetor && Array.isArray(payload.items) ? payload.items : [],
              is_offline_pending: true,
              lastError: q.lastError,
            };
          });
      } catch {
        return [];
      }
    },
  });

  // ── Query Daftar Transaksi ─────────────────────────────────────────────────
  const {
    data: transaksiResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<TransaksiListResponse>({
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

      const rawItems: TransaksiItem[] = Array.isArray(json)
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
            json?.data?.total ??
            json?.total ??
            rawItems.length,
        ) || 0;
      const limit =
        Number(
          rawPagination?.limit ?? json?.data?.limit ?? json?.limit ?? LIMIT,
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
    mutationFn: async ({
      item,
      alasan,
    }: {
      item: TransaksiItem;
      alasan: string;
    }) => {
      if (!canMutateOnline) {
        throw new Error(
          "Koneksi terputus atau tidak stabil. Pembatalan transaksi membutuhkan koneksi online.",
        );
      }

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
    onError: (error: Error) => {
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
  const handleCancelTransaksi = (item: TransaksiItem) => {
    if (item?.is_offline_pending) {
      toast.warning(
        "Transaksi ini masih menunggu sinkronisasi offline dan belum tercatat di server.",
      );
      return;
    }
    if (!canMutateOnline) {
      toast.error(
        "Pembatalan transaksi hanya dapat dilakukan saat koneksi stabil (online).",
      );
      return;
    }
    setTransactionToCancel(item);
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancel = (item: TransaksiItem, alasan: string) => {
    if (cancelMutation.isPending) return;
    cancelMutation.mutate({ item, alasan });
  };

  const handleDraftChange = <K extends keyof TransaksiFilterState>(
    key: K,
    value: TransaksiFilterState[K],
  ) => {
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
    if (!canMutateOnline) {
      toast.warning("Sedang offline. Menampilkan data cache terakhir.");
      return;
    }
    const res = await refetch();
    if (res.isError) {
      toast.error(res.error?.message || "Gagal menyegarkan riwayat transaksi");
    } else {
      toast.success("Riwayat transaksi diperbarui");
    }
  };

  const activeFilterCount = useMemo<number>(() => {
    let count = 0;
    if (appliedFilters.search) count += 1;
    if (appliedFilters.tipe && appliedFilters.tipe !== "ALL") count += 1;
    if (appliedFilters.startDate) count += 1;
    if (appliedFilters.endDate) count += 1;
    if (appliedFilters.nasabahId) count += 1;
    return count;
  }, [appliedFilters]);

  const finalDisplayData = useMemo<TransaksiItem[]>(() => {
    const mergedItems =
      page === 1 && activeFilterCount === 0 && pendingOfflineItems.length > 0
        ? [...pendingOfflineItems, ...safeItems]
        : safeItems;

    return mergedItems.map((item) => ({
      ...item,
      subItems:
        item?.jenis === "SETOR" && Array.isArray(item?.detail_items)
          ? item.detail_items
          : [],
      totalGroupRp:
        item?.jenis === "SETOR"
          ? Number(item?.total_rp || 0)
          : Number(item?.jumlah_tarik || 0),
    }));
  }, [safeItems, pendingOfflineItems, page, activeFilterCount]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="p-5 md:p-6 w-full space-y-4">
      {/* Komponen Export Tersembunyi */}
      <ExportRiwayatTransaksiView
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
              {pendingOfflineItems.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums bg-amber-50/90 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60">
                  <WifiOff className="w-3 h-3" />
                  {pendingOfflineItems.length} antrean offline
                </span>
              )}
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
        onOpenModal={(t: TransaksiItem) => {
          setSelectedGroup(t);
          setIsModalOpen(true);
        }}
        onCancelTransaksi={handleCancelTransaksi}
        formatRupiah={formatRupiah}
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
