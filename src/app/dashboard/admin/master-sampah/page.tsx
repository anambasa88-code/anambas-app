"use client";

import { useEffect, useState } from "react";
import {
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Package,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Pencil,
  LayoutGrid,
  Recycle,
  FileText,
  Wrench,
  Layers,
  Inbox,
  Loader2,
  X,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import MasterSampahModal from "@/components/admin/master-sampah/MasterSampahModal";
import type {
  CategoryColorKey,
  KategoriFilterTab,
  KategoriSampah,
  MasterSampahItem,
  MasterSampahListResponse,
} from "@/types/admin-master-sampah";

const CATEGORIES: {
  value: KategoriFilterTab;
  label: string;
  icon: LucideIcon;
  color: CategoryColorKey;
}[] = [
  { value: "SEMUA", label: "Semua", icon: LayoutGrid, color: "emerald" },
  { value: "PLASTIK", label: "Plastik", icon: Recycle, color: "sky" },
  { value: "KERTAS", label: "Kertas", icon: FileText, color: "emerald" },
  { value: "LOGAM", label: "Logam", icon: Wrench, color: "slate" },
  { value: "CAMPURAN", label: "Campuran", icon: Package, color: "indigo" },
  { value: "LAINNYA", label: "Lainnya", icon: Layers, color: "neutral" },
];

// Palet Warna Kategori Sampah (Cool-Eco Analogous + Neutral Slate)
const CATEGORY_STYLE: Record<
  KategoriSampah,
  { badge: string; dot: string }
> = {
  PLASTIK: {
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-800/60",
    dot: "bg-[#0ea5e9]",
  },
  KERTAS: {
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/60",
    dot: "bg-[#10b981]",
  },
  LOGAM: {
    badge:
      "bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    dot: "bg-[#475569]",
  },
  CAMPURAN: {
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-400 dark:border-indigo-800/60",
    dot: "bg-[#6366f1]",
  },
  LAINNYA: {
    badge:
      "bg-slate-50 text-slate-600 border-slate-200/70 dark:bg-slate-800/70 dark:text-slate-400 dark:border-slate-700/70",
    dot: "bg-[#94a3b8]",
  },
};

const TAB_ACTIVE_STYLE: Record<CategoryColorKey, string> = {
  emerald:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-400 dark:ring-emerald-800",
  sky:
    "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-950/60 dark:text-sky-400 dark:ring-sky-800",
  slate:
    "bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
  indigo:
    "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-400 dark:ring-indigo-800",
  neutral:
    "bg-slate-100 text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700",
};

const ITEMS_PER_PAGE = 20;

const handleAuthRedirect = () => {
  if (typeof window !== "undefined") {
    localStorage.clear();
    window.location.href = "/auth/login";
  }
};

const formatRupiah = (num: number | string | undefined) => {
  const value = Number(num) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
};

async function fetchMasterSampah(
  activeTab: KategoriFilterTab,
  appliedSearch: string,
  currentPage: number,
  signal?: AbortSignal
): Promise<MasterSampahListResponse> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
  if (!token) {
    handleAuthRedirect();
    throw new Error("Token tidak ditemukan, silakan login ulang");
  }

  const queryParams = new URLSearchParams({
    showAll: "true",
    page: String(currentPage),
    limit: String(ITEMS_PER_PAGE),
  });

  if (activeTab !== "SEMUA") {
    queryParams.append("category", activeTab);
  }
  if (appliedSearch !== "") {
    queryParams.append("search", appliedSearch);
  }

  const res = await fetch(
    `/api/master-data/master-sampah?${queryParams.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    }
  );

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      handleAuthRedirect();
      throw new Error("Sesi berakhir, silakan login ulang");
    }
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.message || "Gagal mengambil data master sampah");
  }

  const json = await res.json();
  const payload = json?.data;

  // Mendukung baik kontrak { data: [...], total } maupun { data: { data: [...], total } }
  if (Array.isArray(payload)) {
    return {
      data: payload,
      total: Number(json?.total ?? payload.length) || 0,
    };
  }

  return {
    data: Array.isArray(payload?.data) ? payload.data : [],
    total: Number(payload?.total ?? json?.total ?? 0) || 0,
  };
}

export default function MasterSampahPage() {
  const queryClient = useQueryClient();
  const { isOnline, canMutateOnline } = useNetwork();
  const onlineReady = canMutateOnline ?? isOnline;

  const [activeTab, setActiveTab] = useState<KategoriFilterTab>("SEMUA");
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editData, setEditData] = useState<MasterSampahItem | null>(null);

  // Debounce input pencarian 450ms sebelum mengubah queryKey aktif
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setAppliedSearch((prev) => {
        if (prev !== trimmed) {
          setCurrentPage(1);
        }
        return trimmed;
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    data: response = { data: [], total: 0 },
    isLoading,
    isFetching,
    isError,
    error,
  } = useQuery<MasterSampahListResponse>({
    queryKey: ["admin-master-sampah", { activeTab, appliedSearch, currentPage }],
    queryFn: ({ signal }) =>
      fetchMasterSampah(activeTab, appliedSearch, currentPage, signal),
    networkMode: "offlineFirst",
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isError && error && onlineReady) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memuat data master sampah"
      );
    }
  }, [isError, error, onlineReady]);

  const dataList = Array.isArray(response.data) ? response.data : [];
  const totalData = response.total || 0;
  const totalPages = Math.ceil(totalData / ITEMS_PER_PAGE);

  const handleTabChange = (catValue: KategoriFilterTab) => {
    setActiveTab(catValue);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setAppliedSearch("");
    setCurrentPage(1);
  };

  const handleEdit = (item: MasterSampahItem) => {
    if (!onlineReady) {
      toast.warning("Ubah master sampah dan harga hanya tersedia saat online.");
      return;
    }
    setEditData(item);
    setShowModal(true);
  };

  const handleModalClose = (shouldRefresh?: boolean) => {
    setShowModal(false);
    setEditData(null);
    if (shouldRefresh) {
      queryClient.invalidateQueries({ queryKey: ["admin-master-sampah"] });
    }
  };

  if (isLoading) {
    return (
      <div className="p-5 md:p-6 w-full">
        <div className="animate-pulse space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-3.5 w-64 bg-slate-200/70 dark:bg-slate-800/70 rounded" />
            </div>
            <div className="h-8 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>
          <div className="flex gap-2">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-7 w-20 bg-slate-200/80 dark:bg-slate-800 rounded-lg"
              />
            ))}
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="h-9 bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200/70 dark:border-slate-800" />
            <div className="p-4 space-y-2.5">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg"
                />
              ))}
            </div>
          </div>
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
              Master Sampah
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 rounded-full shadow-2xs tabular-nums">
              {totalData} Barang
            </span>
            {!onlineReady && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/50 rounded-full">
                <WifiOff className="w-3 h-3" />
                Mode Cache Offline
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Katalog jenis sampah beserta standar harga pusat dan rentang batas unit
          </p>
        </div>

        <button
          type="button"
          disabled={!onlineReady}
          title={
            !onlineReady
              ? "Tambah barang membutuhkan koneksi online"
              : "Tambah Barang"
          }
          onClick={() => {
            setEditData(null);
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white text-[12px] font-medium rounded-lg shadow-2xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Barang
        </button>
      </div>

      {/* Filter Toolbar: Category Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeTab === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => handleTabChange(cat.value)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all ${
                  isActive
                    ? `${TAB_ACTIVE_STYLE[cat.color]} font-semibold shadow-2xs`
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Search Input dengan Debounce */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama barang atau keterangan..."
            className="w-full pl-8 pr-8 py-1.5 text-[12px] rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              title="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Data Display Table Container */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs relative min-h-[300px]">
        {/* Overlay spinner saat query berjalan di latar belakang */}
        {isFetching && (
          <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-10 flex items-center justify-center transition-all">
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-3.5 py-1.5 rounded-lg shadow-sm border border-slate-200/80 dark:border-slate-700">
              <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
              <span className="text-[12px] font-medium text-slate-600 dark:text-slate-300">
                Memuat data...
              </span>
            </div>
          </div>
        )}

        {dataList.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2.5">
            <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mx-auto">
              <Inbox className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                Data tidak ditemukan
              </p>
              <p className="text-[12px] text-slate-400 mt-0.5">
                Coba ubah filter kategori atau kata kunci pencarian
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table Header */}
            <div className="hidden md:grid grid-cols-[40px_2fr_1.8fr_1fr_1fr_1fr_80px_48px] gap-3 px-4 py-2.5 border-b border-slate-200/70 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/50">
              {[
                { label: "No", align: "" },
                { label: "Nama Barang", align: "" },
                { label: "Keterangan", align: "" },
                { label: "Harga Pusat", align: "text-right" },
                { label: "Batas Bawah", align: "text-right" },
                { label: "Batas Atas", align: "text-right" },
                { label: "Status", align: "" },
                { label: "Aksi", align: "text-right" },
              ].map((h, i) => (
                <span
                  key={i}
                  className={`text-[11px] font-semibold text-slate-500 uppercase tracking-wider ${h.align}`}
                >
                  {h.label}
                </span>
              ))}
            </div>

            {/* Desktop Rows */}
            <div className="hidden md:block divide-y divide-slate-100 dark:divide-slate-800/80">
              {dataList.map((item, index) => {
                const style =
                  CATEGORY_STYLE[item.kategori_utama] || CATEGORY_STYLE.LAINNYA;
                return (
                  <div
                    key={item.id_barang}
                    className="grid grid-cols-[40px_2fr_1.8fr_1fr_1fr_1fr_80px_48px] gap-3 items-center px-4 py-2.5 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <span className="text-[12px] text-slate-400 font-medium tabular-nums">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </span>

                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`}
                      />
                      <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate">
                        {item.nama_barang}
                      </span>
                    </div>

                    <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                      {item.keterangan_pusat || "-"}
                    </span>

                    <span className="text-[12px] font-semibold text-slate-800 dark:text-slate-200 text-right tabular-nums">
                      {formatRupiah(item.harga_pusat)}
                      <span className="text-[10.5px] font-normal text-slate-400">
                        /kg
                      </span>
                    </span>

                    <span className="text-[12px] text-slate-500 dark:text-slate-400 text-right tabular-nums">
                      {formatRupiah(item.batas_bawah)}
                    </span>

                    <span className="text-[12px] text-slate-500 dark:text-slate-400 text-right tabular-nums">
                      {formatRupiah(item.batas_atas)}
                    </span>

                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          item.is_active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/60 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/50"
                            : "bg-red-50 text-red-700 border-red-200/60 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800/50"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.is_active ? "bg-emerald-500" : "bg-red-500"
                          }`}
                        />
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!onlineReady}
                        onClick={() => handleEdit(item)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                        title={
                          !onlineReady
                            ? "Edit tidak tersedia saat offline"
                            : "Edit Barang"
                        }
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Rows */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {dataList.map((item, index) => {
                const style =
                  CATEGORY_STYLE[item.kategori_utama] || CATEGORY_STYLE.LAINNYA;
                return (
                  <div
                    key={item.id_barang}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <span className="text-[11px] text-slate-400 font-medium w-5 shrink-0 tabular-nums">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </span>

                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`}
                    />

                    <div className="flex-1 min-w-0 pr-1">
                      <p className="text-[12.5px] font-semibold text-slate-800 dark:text-white leading-tight break-words">
                        {item.nama_barang}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {item.keterangan_pusat || "-"}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="text-[12px] font-semibold text-emerald-600 dark:text-emerald-400 block tabular-nums">
                        {formatRupiah(item.harga_pusat)}
                      </span>
                      <span className="text-[9.5px] text-slate-400 block tabular-nums">
                        {formatRupiah(item.batas_bawah)} -{" "}
                        {formatRupiah(item.batas_atas)}
                      </span>
                    </div>

                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded-full text-[9.5px] font-medium shrink-0 ${
                        item.is_active
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                          : "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400"
                      }`}
                    >
                      {item.is_active ? "Aktif" : "Off"}
                    </span>

                    <button
                      type="button"
                      disabled={!onlineReady}
                      onClick={() => handleEdit(item)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 disabled:opacity-40 disabled:pointer-events-none transition-colors shrink-0"
                      title={
                        !onlineReady
                          ? "Edit tidak tersedia saat offline"
                          : "Edit"
                      }
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-4 py-2.5 border-t border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                <p className="text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Menampilkan{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                    {Math.min(currentPage * ITEMS_PER_PAGE, totalData)}
                  </span>{" "}
                  dari{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {totalData}
                  </span>{" "}
                  data
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1 || isFetching}
                    className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[12px] font-medium text-slate-600 dark:text-slate-300 px-1.5 tabular-nums">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages || isFetching}
                    className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <MasterSampahModal
          isOpen={showModal}
          onClose={handleModalClose}
          editData={editData}
          defaultKategori={activeTab === "SEMUA" ? "PLASTIK" : activeTab}
        />
      )}
    </div>
  );
}
