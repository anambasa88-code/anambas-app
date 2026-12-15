"use client";

import { useState, useEffect, useMemo } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Users,
  Plus,
  RefreshCw,
  Search,
  X,
  Wallet,
  ShieldAlert,
  WifiOff,
} from "lucide-react";

import type { NasabahItem, PaginationMeta } from "@/types/nasabah";
import { useNetwork } from "@/context/NetworkContext";
import {
  saveMasterData,
  getMasterData,
  STORE_NASABAH,
} from "@/lib/offlineQueue";
import TambahNasabahModal from "@/components/petugas/nasabah/TambahNasabahModal";
import EditNasabahModal from "@/components/petugas/nasabah/EditNasabahModal";
import NasabahTable from "@/components/petugas/nasabah/NasabahTable";

const LIMIT = 20;

const formatRp = (n: number | string | null | undefined): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(n) || 0);



export default function DaftarNasabahPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { canMutateOnline } = useNetwork();

  // Separated Filter States (Input sementara vs Filter yang diterapkan)
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Modal States
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [selectedNasabah, setSelectedNasabah] = useState<NasabahItem | null>(
    null,
  );

  // Debounce sinkronisasi searchInput -> appliedSearch (450ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== appliedSearch) {
        setAppliedSearch(trimmed);
        setPage(1);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput, appliedSearch]);

  const filterOfflineCache = (
    items: NasabahItem[],
    keyword: string,
  ): { data: NasabahItem[]; pagination: PaginationMeta } => {
    const safeList = Array.isArray(items) ? items : [];
    const q = keyword.toLowerCase();
    const filtered = q
      ? safeList.filter(
        (item) =>
          String(item.nama_lengkap || "")
            .toLowerCase()
            .includes(q) ||
          String(item.nickname || "")
            .toLowerCase()
            .includes(q) ||
          String(item.nik || "").includes(keyword),
      )
      : safeList;

    return {
      data: filtered,
      pagination: {
        total: filtered.length,
        totalPages: 1,
        limit: LIMIT,
      },
    };
  };

  // ── Query Daftar Nasabah ───────────────────────────────────────────────────
  const {
    data: nasabahResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["petugas-daftar-nasabah", page, appliedSearch],
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
    queryFn: async ({ signal }) => {
      if (!canMutateOnline) {
        const cachedNasabah = await getMasterData<NasabahItem>(STORE_NASABAH);
        return filterOfflineCache(cachedNasabah, appliedSearch);
      }

      try {
        const token =
          typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";
        const params = new URLSearchParams({
          page: String(page),
          limit: String(LIMIT),
          search: appliedSearch,
        });

        const res = await fetch(`/api/users/nasabah?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });

        if (!res.ok) {
          throw new Error("Gagal memuat data nasabah");
        }

        const json = await res.json();
        const currentData: NasabahItem[] = Array.isArray(json?.data)
          ? json.data
          : [];
        const paginationMeta: PaginationMeta = json?.pagination || {
          total: currentData.length,
          totalPages: 1,
          limit: LIMIT,
        };

        if (!appliedSearch && page === 1 && typeof window !== "undefined") {
          await saveMasterData(STORE_NASABAH, currentData);
        }

        return {
          data: currentData,
          pagination: paginationMeta,
        };
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        const cachedNasabah = await getMasterData<NasabahItem>(STORE_NASABAH);
        if (Array.isArray(cachedNasabah) && cachedNasabah.length > 0) {
          return filterOfflineCache(cachedNasabah, appliedSearch);
        }
        throw err;
      }
    },
  });

  const nasabah = Array.isArray(nasabahResponse?.data)
    ? nasabahResponse.data
    : [];
  const pagination: PaginationMeta = nasabahResponse?.pagination || {
    total: 0,
    totalPages: 1,
    limit: LIMIT,
  };

  // ── Mutasi Moderasi (Reset PIN & Unblock) ──────────────────────────────────
  const resetPinMutation = useMutation({
    mutationFn: async ({ userId }: { userId: number; nama: string }) => {
      if (!canMutateOnline) {
        throw new Error("Reset PIN membutuhkan koneksi internet stabil.");
      }
      const token = localStorage.getItem("bs_token");
      const res = await fetch("/api/auth/moderation/reset-pin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUserId: userId }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Gagal mereset PIN");
      return result;
    },
    onMutate: ({ userId }) => {
      setActionLoading(userId);
    },
    onSuccess: (result, { nama }) => {
      toast.success(result?.message || `PIN ${nama} berhasil direset`);
      queryClient.invalidateQueries({ queryKey: ["petugas-daftar-nasabah"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Gagal mereset PIN");
    },
    onSettled: () => {
      setActionLoading(null);
    },
  });

  const unblockMutation = useMutation({
    mutationFn: async ({ userId }: { userId: number; nama: string }) => {
      if (!canMutateOnline) {
        throw new Error("Buka blokir akun membutuhkan koneksi internet stabil.");
      }
      const token = localStorage.getItem("bs_token");
      const res = await fetch("/api/auth/moderation/unblock", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUserId: userId }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Gagal membuka blokir");
      return result;
    },
    onMutate: ({ userId }) => {
      setActionLoading(userId);
    },
    onSuccess: (result, { nama }) => {
      toast.success(result?.message || `Blokir akun ${nama} telah dibuka`);
      queryClient.invalidateQueries({ queryKey: ["petugas-daftar-nasabah"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Gagal membuka blokir");
    },
    onSettled: () => {
      setActionLoading(null);
    },
  });

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleManualRefresh = async () => {
    if (!canMutateOnline) {
      toast.info("Mode offline: Menampilkan data tersimpan di perangkat");
      return;
    }
    const res = await refetch();
    if (res.isError) {
      toast.error(res.error?.message || "Gagal menyegarkan data nasabah");
    } else {
      toast.success("Data nasabah berhasil diperbarui");
    }
  };

  const handleImmediateSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
  };

  const handleOpenTambahModal = () => {
    if (!canMutateOnline) {
      toast.error(
        "Pendaftaran nasabah baru membutuhkan koneksi internet stabil.",
      );
      return;
    }
    setShowModal(true);
  };

  const handleResetPin = (userId: number, nama: string) => {
    if (!canMutateOnline) {
      toast.error("Reset PIN membutuhkan koneksi internet stabil.");
      return;
    }
    toast.warning(`Reset PIN untuk ${nama}?`, {
      description: "PIN nasabah akan dikembalikan ke pengaturan bawaan.",
      action: {
        label: "Ya, Reset",
        onClick: () => {
          if (resetPinMutation.isPending) return;
          resetPinMutation.mutate({ userId, nama });
        },
      },
      cancel: { label: "Batal", onClick: () => { } },
      duration: 5000,
    });
  };

  const handleUnblock = (userId: number, nama: string) => {
    if (!canMutateOnline) {
      toast.error("Buka blokir akun membutuhkan koneksi internet stabil.");
      return;
    }
    toast.warning(`Buka blokir akun ${nama}?`, {
      description: "Nasabah akan dapat kembali masuk dan bertransaksi.",
      action: {
        label: "Ya, Buka Blokir",
        onClick: () => {
          if (unblockMutation.isPending) return;
          unblockMutation.mutate({ userId, nama });
        },
      },
      cancel: { label: "Batal", onClick: () => { } },
      duration: 5000,
    });
  };

  const handleEdit = (nasabahData: NasabahItem) => {
    if (!canMutateOnline) {
      toast.error("Edit profil nasabah membutuhkan koneksi internet stabil.");
      return;
    }
    setSelectedNasabah(nasabahData);
    setShowEditModal(true);
  };

  const handleCloseEditModal = async (refresh?: boolean) => {
    setShowEditModal(false);
    setSelectedNasabah(null);
    if (refresh === true) {
      await queryClient.invalidateQueries({
        queryKey: ["petugas-daftar-nasabah"],
      });
    }
  };

  // Ringkasan metrik halaman aktif
  const { totalSaldoHalaman, totalDiblokirHalaman } = useMemo(() => {
    return nasabah.reduce(
      (acc, item) => ({
        totalSaldoHalaman:
          acc.totalSaldoHalaman + (Number(item.total_saldo) || 0),
        totalDiblokirHalaman:
          acc.totalDiblokirHalaman + (item.is_blocked ? 1 : 0),
      }),
      { totalSaldoHalaman: 0, totalDiblokirHalaman: 0 },
    );
  }, [nasabah]);

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Daftar Nasabah
            </h1>
            {!canMutateOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" />
                Mode Offline
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola akun nasabah unit, saldo tabungan aktif, serta layanan setor
            dan tarik tunai
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isFetching}
            title="Segarkan Data"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${isFetching ? "animate-spin text-emerald-600" : ""
                }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenTambahModal}
            disabled={!canMutateOnline}
            title={
              canMutateOnline
                ? "Tambah Nasabah Baru"
                : "Mode Offline - Fitur Terkunci"
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[12px] font-semibold transition-colors shadow-2xs active:scale-[0.99] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Nasabah</span>
          </button>
        </div>
      </div>

      {/* Summary Cards (Compact SaaS Metric Strip) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 md:p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Total Nasabah Terdaftar
            </p>
            <p className="text-[20px] font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {pagination.total.toLocaleString("id-ID")}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center">
            <Users className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 md:p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Saldo Aktif (Halaman Ini)
            </p>
            <p className="text-[20px] font-bold text-sky-600 dark:text-sky-400 tabular-nums mt-1">
              {formatRp(totalSaldoHalaman)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg border border-sky-200/80 dark:border-sky-500/20 bg-sky-50/70 dark:bg-sky-500/10 flex items-center justify-center">
            <Wallet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 md:p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Status Akun Diblokir
            </p>
            <p className="text-[20px] font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {totalDiblokirHalaman}{" "}
              <span className="text-[12px] font-normal text-slate-400">
                akun
              </span>
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-2xs">
        <form
          onSubmit={handleImmediateSearch}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
        >
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari nama lengkap, username, atau NIK..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-lg text-[13px] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/15 transition-all"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
            {appliedSearch ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium">
                Filter: &ldquo;{appliedSearch}&rdquo;
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ) : (
              <span>Menampilkan {pagination.limit} data per halaman</span>
            )}
          </div>
        </form>
      </div>

      {/* Data Table */}
      <NasabahTable
        data={nasabah}
        loading={isLoading}
        isFetching={isFetching}
        page={page}
        pagination={pagination}
        actionLoading={actionLoading}
        onPageChange={setPage}
        onSetor={(id: number) =>
          router.push(`/dashboard/petugas/daftar-nasabah/${id}/setor`)
        }
        onTarik={(id: number) =>
          router.push(`/dashboard/petugas/daftar-nasabah/${id}/tarik`)
        }
        onDetail={(id: number) =>
          router.push(`/dashboard/petugas/detail-nasabah/${id}`)
        }
        onEdit={handleEdit}
        onResetPin={handleResetPin}
        onUnblock={handleUnblock}
      />

      {/* Modals */}
      <TambahNasabahModal
        isOpen={showModal}
        onClose={async (refresh?: boolean) => {
          setShowModal(false);
          if (refresh === true) {
            await queryClient.invalidateQueries({
              queryKey: ["petugas-daftar-nasabah"],
            });
          }
        }}
      />

      <EditNasabahModal
        isOpen={showEditModal}
        onClose={handleCloseEditModal}
        nasabah={selectedNasabah}
        onSuccess={async () => {
          await queryClient.invalidateQueries({
            queryKey: ["petugas-daftar-nasabah"],
          });
        }}
      />

    </div>
  );
}
