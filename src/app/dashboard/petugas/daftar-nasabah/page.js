"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import TambahNasabahModal from "@/components/petugas/nasabah/TambahNasabahModal";
import EditNasabahModal from "@/components/petugas/nasabah/EditNasabahModal";
import NasabahTable from "@/components/petugas/nasabah/NasabahTable";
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
import {
  saveMasterData,
  getMasterData,
  STORE_NASABAH,
} from "@/lib/offlineQueue";

const formatRp = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(n || 0);

export default function DaftarNasabahPage() {
  const router = useRouter();
  const abortControllerRef = useRef(null);

  // Data & Loading States
  const [nasabah, setNasabah] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  // Separated Filter States (Input sementara vs Filter yang diterapkan)
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 20,
  });

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedNasabah, setSelectedNasabah] = useState(null);

  // Debounce sinkronisasi searchInput -> appliedSearch
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== appliedSearch) {
        setAppliedSearch(searchInput.trim());
        setPage(1);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput, appliedSearch]);

  // Fetch data dengan AbortController untuk mencegah race condition
  const fetchNasabah = useCallback(
    async ({ notifySuccess = false } = {}) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      try {
        // MODE OFFLINE: Ambil dari cache IndexedDB
        if (typeof window !== "undefined" && !navigator.onLine) {
          setIsOffline(true);
          const cachedNasabah = await getMasterData(STORE_NASABAH);
          const filteredCache = appliedSearch
            ? (cachedNasabah || []).filter(
                (item) =>
                  item.nama_lengkap
                    ?.toLowerCase()
                    .includes(appliedSearch.toLowerCase()) ||
                  item.nickname
                    ?.toLowerCase()
                    .includes(appliedSearch.toLowerCase()) ||
                  item.nik?.includes(appliedSearch)
              )
            : cachedNasabah || [];

          setNasabah(filteredCache);
          setPagination({
            total: filteredCache.length,
            totalPages: 1,
            limit: 20,
          });
          if (notifySuccess) {
            toast.info("Mode offline: Menampilkan data tersimpan di perangkat");
          }
          return;
        }

        setIsOffline(false);
        const token = localStorage.getItem("bs_token");
        const params = new URLSearchParams({
          page: page.toString(),
          limit: "20",
          search: appliedSearch,
        });

        const res = await fetch(`/api/users/nasabah?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Gagal memuat data nasabah");
        }

        const data = await res.json();
        const currentData = data.data || [];

        setNasabah(currentData);
        setPagination(
          data.pagination || { total: 0, totalPages: 1, limit: 20 }
        );

        // Simpan ke IndexedDB saat halaman 1 & tanpa filter pencarian
        if (!appliedSearch && page === 1 && typeof window !== "undefined") {
          await saveMasterData(STORE_NASABAH, currentData);
        }

        if (notifySuccess) {
          toast.success("Data nasabah berhasil diperbarui");
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        toast.error(err.message || "Terjadi kesalahan saat memuat data");
      } finally {
        if (abortControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [page, appliedSearch]
  );

  useEffect(() => {
    fetchNasabah();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchNasabah]);

  const handleImmediateSearch = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
  };

  const handleResetPin = (userId, nama) => {
    toast.warning(`Reset PIN untuk ${nama}?`, {
      description: "PIN nasabah akan dikembalikan ke pengaturan bawaan.",
      action: {
        label: "Ya, Reset",
        onClick: async () => {
          setActionLoading(userId);
          try {
            const token = localStorage.getItem("bs_token");
            const res = await fetch("/api/auth/moderation/reset-pin", {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ targetUserId: userId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Gagal mereset PIN");

            await fetchNasabah();
            toast.success(data.message || `PIN ${nama} berhasil direset`);
          } catch (err) {
            toast.error(err.message);
          } finally {
            setActionLoading(null);
          }
        },
      },
      cancel: { label: "Batal", onClick: () => {} },
      duration: 5000,
    });
  };

  const handleUnblock = (userId, nama) => {
    toast.warning(`Buka blokir akun ${nama}?`, {
      description: "Nasabah akan dapat kembali masuk dan bertransaksi.",
      action: {
        label: "Ya, Buka Blokir",
        onClick: async () => {
          setActionLoading(userId);
          try {
            const token = localStorage.getItem("bs_token");
            const res = await fetch("/api/auth/moderation/unblock", {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ targetUserId: userId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Gagal membuka blokir");

            await fetchNasabah();
            toast.success(data.message || `Blokir akun ${nama} telah dibuka`);
          } catch (err) {
            toast.error(err.message);
          } finally {
            setActionLoading(null);
          }
        },
      },
      cancel: { label: "Batal", onClick: () => {} },
      duration: 5000,
    });
  };

  const handleEdit = (nasabahData) => {
    setSelectedNasabah(nasabahData);
    setShowEditModal(true);
  };

  const handleCloseEditModal = async (refresh) => {
    setShowEditModal(false);
    setSelectedNasabah(null);
    if (refresh === true) {
      await fetchNasabah();
    }
  };

  // Ringkasan metrik halaman aktif
  const totalSaldoHalaman = nasabah.reduce(
    (acc, item) => acc + (Number(item.total_saldo) || 0),
    0
  );
  const totalDiblokirHalaman = nasabah.filter((item) => item.is_blocked).length;

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Daftar Nasabah
            </h1>
            {isOffline && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" />
                Mode Offline
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola akun nasabah unit, saldo tabungan aktif, serta layanan setor dan tarik tunai
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => fetchNasabah({ notifySuccess: true })}
            disabled={loading}
            title="Segarkan Data"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${
                loading ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold transition-colors shadow-2xs active:scale-[0.99] cursor-pointer"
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
        loading={loading}
        page={page}
        pagination={pagination}
        actionLoading={actionLoading}
        onPageChange={setPage}
        onSetor={(id) =>
          router.push(`/dashboard/petugas/daftar-nasabah/${id}/setor`)
        }
        onTarik={(id) =>
          router.push(`/dashboard/petugas/daftar-nasabah/${id}/tarik`)
        }
        onDetail={(id) =>
          router.push(`/dashboard/petugas/detail-nasabah/${id}`)
        }
        onEdit={handleEdit}
        onResetPin={handleResetPin}
        onUnblock={handleUnblock}
      />

      {/* Modals */}
      <TambahNasabahModal
        isOpen={showModal}
        onClose={async (refresh) => {
          setShowModal(false);
          if (refresh === true) {
            await fetchNasabah();
          }
        }}
      />

      <EditNasabahModal
        isOpen={showEditModal}
        onClose={handleCloseEditModal}
        nasabah={selectedNasabah}
        onSuccess={async () => {
          await fetchNasabah();
        }}
      />
    </div>
  );
}