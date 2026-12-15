"use client";

import { useState, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import ExportDetailNasabah, {
  type ExportDetailHandle,
} from "@/components/petugas/nasabah/ExportDetailNasabah";
import DetailTransaksiModal from "@/components/petugas/transaksi/DetailTransaksiModal";
import CancelTransaksiModal from "@/components/petugas/transaksi/CancelTransaksiModal";
import EditSaldoModal from "@/components/petugas/transaksi/EditSaldoModal";
import NasabahProfileHeader from "@/components/petugas/detail-nasabah/NasabahProfileHeader";
import NasabahStatsGrid from "@/components/petugas/detail-nasabah/NasabahStatsGrid";
import RiwayatTransaksiTable from "@/components/petugas/detail-nasabah/RiwayatTransaksiTable";
import {
  RefreshCw,
  FileSpreadsheet,
  FileText,
  ArrowLeft,
  Plus,
  MinusCircle,
  Edit,
  WifiOff,
} from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import type {
  DetailNasabahResponse,
  DetailTransaksiItem,
} from "@/types/nasabah";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
});

const formatRupiah = (num: number | string) =>
  idrFormatter.format(Number(num) || 0);

export default function DetailNasabahPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const exportRef = useRef<ExportDetailHandle | null>(null);
  const nasabahId = params?.id;
  const { isOffline, reportNetworkSuccess, reportNetworkFailure } =
    useNetwork();

  const [filter, setFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const [exportingType, setExportingType] = useState<"excel" | "pdf" | null>(
    null,
  );

  const [selectedTransaction, setSelectedTransaction] =
    useState<DetailTransaksiItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [transactionToCancel, setTransactionToCancel] =
    useState<DetailTransaksiItem | null>(null);
  const [showEditSaldoModal, setShowEditSaldoModal] = useState(false);

  const cacheKey = `cache_detail_nasabah_${nasabahId}`;

  const {
    data: detailResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<DetailNasabahResponse, Error>({
    queryKey: ["petugas-detail-nasabah", nasabahId, filter, page],
    enabled: Boolean(nasabahId),
    networkMode: "offlineFirst",
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const isDefaultView = filter === "SEMUA" && page === 1;

      const readCachedDetail = (): DetailNasabahResponse | null => {
        if (typeof window === "undefined") return null;
        const raw = localStorage.getItem(cacheKey);
        if (!raw) return null;
        return { ...JSON.parse(raw), _fromCache: true };
      };

      if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        if (isDefaultView) {
          const cached = readCachedDetail();
          if (cached) return cached;
        }
        throw new Error(
          "Detail nasabah ini belum tersimpan di cache perangkat.",
        );
      }

      const token = localStorage.getItem("bs_token");
      if (!token) {
        toast.error("Token tidak ditemukan");
        router.push("/login");
        throw new Error("Token tidak ditemukan");
      }

      const start = performance.now();
      try {
        const res = await fetch(
          `/api/users/petugas/detail-nasabah/${nasabahId}?type=${filter}&page=${page}&limit=20`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal,
          },
        );

        if (!res.ok) {
          if (res.status === 401) {
            toast.error("Sesi berakhir");
            localStorage.clear();
            router.push("/login");
            throw new Error("Sesi berakhir");
          }
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || "Gagal mengambil data nasabah");
        }

        reportNetworkSuccess(performance.now() - start);
        const json: DetailNasabahResponse = await res.json();

        if (isDefaultView && typeof window !== "undefined") {
          localStorage.setItem(cacheKey, JSON.stringify(json));
        }

        return { ...json, _fromCache: false };
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        if (err instanceof TypeError) {
          reportNetworkFailure();
          if (isDefaultView) {
            const cached = readCachedDetail();
            if (cached) return cached;
          }
        }
        throw err;
      }
    },
  });

  const cancelMutation = useMutation<
    unknown,
    Error,
    { item: DetailTransaksiItem; alasan: string }
  >({
    mutationFn: async ({ item, alasan }) => {
      if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        throw new Error("Pembatalan transaksi membutuhkan koneksi internet.");
      }

      const token = localStorage.getItem("bs_token");
      if (!token) throw new Error("Sesi tidak valid");

      const endpoint =
        item.jenis === "SETOR"
          ? "/api/transaksi/cancel-setor"
          : "/api/transaksi/cancel-tarik";

      const payload =
        item.jenis === "SETOR"
          ? { id_setor: item.group_id || item.id_setor, alasan_batal: alasan }
          : { id_tarik: item.id_tarik, alasan_batal: alasan };

      const start = performance.now();
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || "Gagal membatalkan transaksi");
      }
      reportNetworkSuccess(performance.now() - start);
      return result;
    },
    onSuccess: () => {
      toast.success("Transaksi berhasil dibatalkan");
      setIsCancelModalOpen(false);
      setTransactionToCancel(null);
      queryClient.invalidateQueries({
        queryKey: ["petugas-detail-nasabah", nasabahId],
      });
    },
    onError: (error) => {
      if (
        error.message?.includes("prisma") ||
        error.message?.includes("invocation")
      ) {
        toast.error(
          "Gagal memproses ke database. Format ID Transaksi tidak sesuai.",
        );
      } else {
        toast.error(error.message || "Terjadi kesalahan pada server.");
      }
    },
  });

  const nasabah = detailResponse?.nasabah || null;
  const rawData = Array.isArray(detailResponse?.data)
    ? detailResponse.data
    : [];
  const summary = detailResponse?.summary || {};
  const pagination = {
    page: detailResponse?.pagination?.page ?? page,
    limit: detailResponse?.pagination?.limit ?? 20,
    total: detailResponse?.pagination?.total ?? 0,
    totalPages: detailResponse?.pagination?.totalPages ?? 1,
  };

  const finalDisplayData = useMemo(() => {
    const safeList = Array.isArray(rawData) ? rawData : [];
    return safeList.map((item) => ({
      ...item,
      isBatal:
        item.status === "DIBATALKAN" ||
        Boolean(item.alasan_batal) ||
        item.is_cancelled === true,
      subItems:
        item.jenis === "SETOR" && Array.isArray(item.detail_items)
          ? item.detail_items
          : [],
      totalGroupRp:
        item.jenis === "SETOR"
          ? Number(item.total_rp || 0)
          : Number(item.jumlah_tarik || 0),
    }));
  }, [rawData]);

  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter);
    setPage(1);
  };

  const handleExport = async (type: "excel" | "pdf") => {
    if (!exportRef.current || exportingType || !nasabah) return;
    try {
      setExportingType(type);
      if (type === "excel") {
        await exportRef.current.generateExcel();
      } else {
        await exportRef.current.generatePDF();
      }
    } catch {
      toast.error("Gagal mengekspor dokumen");
    } finally {
      setExportingType(null);
    }
  };

  const handleConfirmCancel = async (
    item: DetailTransaksiItem,
    alasan: string,
  ) => {
    if (cancelMutation.isPending) return;
    await cancelMutation.mutateAsync({ item, alasan });
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      <ExportDetailNasabah
        ref={exportRef}
        nasabah={nasabah}
        data={rawData}
        filter={filter}
      />

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 shadow-2xs"
            title="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
                Detail Nasabah
              </h1>
              {(detailResponse?._fromCache || isOffline) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400 text-[11px] font-medium">
                  <WifiOff className="w-3 h-3" />
                  Mode Cache
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Profil akun, ringkasan berat terkumpul, dan riwayat transaksi
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              router.push(`/dashboard/petugas/daftar-nasabah/${nasabahId}/setor`)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Setor
          </button>
          <button
            type="button"
            onClick={() =>
              router.push(`/dashboard/petugas/daftar-nasabah/${nasabahId}/tarik`)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-medium bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors shadow-2xs"
          >
            <MinusCircle className="w-3.5 h-3.5" />
            Tarik
          </button>
          <button
            type="button"
            onClick={() => setShowEditSaldoModal(true)}
            disabled={!nasabah && !nasabahId}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12px] font-medium bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 border border-sky-200/80 dark:border-sky-800/60 hover:bg-sky-50 dark:hover:bg-sky-950/30 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <Edit className="w-3.5 h-3.5" />
            Edit Saldo
          </button>
        </div>
      </div>

      {/* Profil Identitas Nasabah */}
      <NasabahProfileHeader nasabah={nasabah} isLoading={isLoading} />

      {/* Grid Statistik Interaktif */}
      <NasabahStatsGrid
        nasabah={nasabah}
        summary={summary}
        formatRupiah={formatRupiah}
        isLoading={isLoading}
      />

      {/* Filter & Export Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-2xs flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 rounded-lg p-1">
          {["SEMUA", "SETOR", "TARIK"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleFilterChange(type)}
              className={`px-3 py-1 rounded-md text-[11px] font-medium transition-colors ${
                filter === type
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200/80 dark:border-slate-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => handleExport("excel")}
            disabled={
              isLoading ||
              rawData.length === 0 ||
              Boolean(exportingType) ||
              !nasabah
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 border border-slate-200/80 dark:border-slate-800 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 disabled:opacity-50 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{exportingType === "excel" ? "Menyiapkan..." : "Excel"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={
              isLoading ||
              rawData.length === 0 ||
              Boolean(exportingType) ||
              !nasabah
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{exportingType === "pdf" ? "Menyiapkan..." : "PDF"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isOffline) {
                toast.info("Sedang offline. Menampilkan data cache terakhir.");
                return;
              }
              refetch();
            }}
            disabled={isFetching || isOffline}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Tabel Riwayat Transaksi */}
      <RiwayatTransaksiTable
        data={finalDisplayData}
        pagination={pagination}
        page={page}
        setPage={setPage}
        isLoading={isLoading}
        isFetching={isFetching}
        isCancelling={cancelMutation.isPending}
        formatRupiah={formatRupiah}
        onOpenDetail={(item: DetailTransaksiItem) => {
          setSelectedTransaction(item);
          setIsModalOpen(true);
        }}
        onCancelTransaksi={(item: DetailTransaksiItem) => {
          if (isOffline) {
            toast.error("Pembatalan transaksi membutuhkan koneksi internet.");
            return;
          }
          setTransactionToCancel(item);
          setIsCancelModalOpen(true);
        }}
      />

      {/* Modal Detail Transaksi */}
      <DetailTransaksiModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTransaction(null);
        }}
        transaction={selectedTransaction}
        formatRupiah={formatRupiah}
      />

      {/* Modal Edit Saldo */}
      <EditSaldoModal
        isOpen={showEditSaldoModal}
        onClose={() => setShowEditSaldoModal(false)}
        nasabahId={nasabah?.id_user ?? nasabahId ?? ""}
        nasabahNama={nasabah?.nama_lengkap}
        nasabahSaldo={nasabah?.total_saldo || 0}
        onSuccess={() =>
          queryClient.invalidateQueries({
            queryKey: ["petugas-detail-nasabah", nasabahId],
          })
        }
      />

      {/* Modal Cancel Transaksi */}
      <CancelTransaksiModal
        isOpen={isCancelModalOpen}
        onClose={() => {
          if (!cancelMutation.isPending) {
            setIsCancelModalOpen(false);
            setTransactionToCancel(null);
          }
        }}
        onConfirm={handleConfirmCancel}
        transaction={transactionToCancel}
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
