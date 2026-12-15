"use client";

import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import type { LucideIcon } from "lucide-react";
import {
  Tag,
  Edit3,
  Search,
  LayoutGrid,
  Recycle,
  Wrench,
  FileText,
  Package,
  Layers,
  RefreshCw,
  WifiOff,
  PackageX,
  X,
} from "lucide-react";

import type {
  BarangMaster,
  HargaLokalItem,
  HargaLokalQueryResult,
} from "@/types/transaksi";
import { useNetwork } from "@/context/NetworkContext";
import {
  STORE_HARGA,
  getMasterData,
  saveMasterData,
} from "@/lib/offlineQueue";
import HargaLokalModal from "@/components/petugas/harga-lokal/HargaLokalModal";

interface CategoryTabConfig {
  value: string;
  label: string;
  icon: LucideIcon;
  dot: string;
  activeText: string;
}

const CATEGORIES: CategoryTabConfig[] = [
  {
    value: "SEMUA",
    label: "Semua",
    icon: LayoutGrid,
    dot: "bg-emerald-500",
    activeText: "text-slate-900 dark:text-white",
  },
  {
    value: "PLASTIK",
    label: "Plastik",
    icon: Recycle,
    dot: "bg-sky-500",
    activeText: "text-sky-700 dark:text-sky-400",
  },
  {
    value: "KERTAS",
    label: "Kertas",
    icon: FileText,
    dot: "bg-emerald-500",
    activeText: "text-emerald-700 dark:text-emerald-400",
  },
  {
    value: "LOGAM",
    label: "Logam",
    icon: Wrench,
    dot: "bg-slate-600 dark:bg-slate-400",
    activeText: "text-slate-800 dark:text-slate-200",
  },
  {
    value: "CAMPURAN",
    label: "Campuran",
    icon: Package,
    dot: "bg-indigo-500",
    activeText: "text-indigo-700 dark:text-indigo-400",
  },
  {
    value: "LAINNYA",
    label: "Lainnya",
    icon: Layers,
    dot: "bg-slate-400",
    activeText: "text-slate-700 dark:text-slate-300",
  },
];

const CATEGORY_BADGES: Record<string, string> = {
  PLASTIK:
    "bg-sky-50/80 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60",
  KERTAS:
    "bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60",
  LOGAM:
    "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700",
  CAMPURAN:
    "bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/60",
  LAINNYA:
    "bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 border-slate-200/70 dark:border-slate-700/70",
};

const formatRupiah = (num: number | string | null | undefined): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

// Wrapper kompatibel TypeScript untuk komponen modal .js
const HargaLokalModalView = HargaLokalModal as React.ComponentType<{
  isOpen: boolean;
  onClose: () => void;
  barang: BarangMaster | null;
  currentLokal?: number | string;
}>;

export default function HargaLokalPage() {
  const { canMutateOnline } = useNetwork();

  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("SEMUA");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedBarang, setSelectedBarang] = useState<BarangMaster | null>(
    null,
  );

  // Debounce pencarian 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(searchInput.trim().toLowerCase());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, refetch } =
    useQuery<HargaLokalQueryResult>({
      queryKey: ["petugas-harga-lokal"],
      staleTime: 1000 * 60 * 3,
      queryFn: async ({ signal }) => {
        // Jika offline / jaringan tidak stabil, langsung baca snapshot IndexedDB STORE_HARGA
        if (!canMutateOnline) {
          const cachedMaster = await getMasterData<BarangMaster>(STORE_HARGA);
          if (Array.isArray(cachedMaster) && cachedMaster.length > 0) {
            const derivedLokal: HargaLokalItem[] = cachedMaster
              .filter(
                (item) =>
                  item.harga_lokal !== null && item.harga_lokal !== undefined,
              )
              .map((item) => ({
                barang_id: Number(item.id_barang),
                harga_lokal: Number(item.harga_lokal),
              }));

            return {
              masterData: cachedMaster,
              hargaLokalData: derivedLokal,
            };
          }
        }

        try {
          const token =
            typeof window !== "undefined"
              ? localStorage.getItem("bs_token")
              : "";
          const headers = { Authorization: `Bearer ${token}` };

          const [masterRes, lokalRes] = await Promise.all([
            fetch("/api/master-data/master-sampah", { headers, signal }),
            fetch("/api/users/petugas/harga-lokal", { headers, signal }),
          ]);

          if (!masterRes.ok || !lokalRes.ok) {
            throw new Error("Gagal memuat data harga lokal unit");
          }

          const [masterJson, lokalJson] = await Promise.all([
            masterRes.json(),
            lokalRes.json(),
          ]);

          const rawMaster = masterJson?.data?.data ?? masterJson?.data ?? [];
          const rawLokal = lokalJson?.data ?? [];

          const safeMaster: BarangMaster[] = Array.isArray(rawMaster)
            ? rawMaster
            : [];
          const safeLokal: HargaLokalItem[] = Array.isArray(rawLokal)
            ? rawLokal
            : [];

          // Perbarui snapshot IndexedDB STORE_HARGA agar halaman Setor & Harga Lokal sinkron offline
          if (safeMaster.length > 0) {
            const lokalLookup = new Map<number, number>();
            safeLokal.forEach((l) => {
              lokalLookup.set(Number(l.barang_id), Number(l.harga_lokal));
            });

            const mergedSnapshot: BarangMaster[] = safeMaster.map((item) => {
              const idBarang = Number(item.id_barang);
              const hargaLokal = lokalLookup.has(idBarang)
                ? lokalLookup.get(idBarang)!
                : (item.harga_lokal ?? null);

              return {
                ...item,
                id_barang: idBarang,
                harga_lokal: hargaLokal,
                harga_aktif:
                  hargaLokal !== null && hargaLokal !== undefined
                    ? hargaLokal
                    : Number(item.harga_pusat || 0),
              };
            });

            await saveMasterData(STORE_HARGA, mergedSnapshot);
          }

          return {
            masterData: safeMaster,
            hargaLokalData: safeLokal,
          };
        } catch (err) {
          // Fallback ke IndexedDB jika fetch gagal di tengah jalan
          const cachedMaster = await getMasterData<BarangMaster>(STORE_HARGA);
          if (Array.isArray(cachedMaster) && cachedMaster.length > 0) {
            const derivedLokal: HargaLokalItem[] = cachedMaster
              .filter(
                (item) =>
                  item.harga_lokal !== null && item.harga_lokal !== undefined,
              )
              .map((item) => ({
                barang_id: Number(item.id_barang),
                harga_lokal: Number(item.harga_lokal),
              }));

            return {
              masterData: cachedMaster,
              hargaLokalData: derivedLokal,
            };
          }
          throw err;
        }
      },
    });

  const masterData = Array.isArray(data?.masterData) ? data.masterData : [];
  const hargaLokalData = Array.isArray(data?.hargaLokalData)
    ? data.hargaLokalData
    : [];

  const lokalMap = useMemo(() => {
    const map = new Map<number, HargaLokalItem>();
    hargaLokalData.forEach((item) => {
      map.set(Number(item.barang_id), item);
    });
    return map;
  }, [hargaLokalData]);


  const filteredData = useMemo<BarangMaster[]>(() => {
    return masterData.filter((item) => {
      const matchCategory =
        activeTab === "SEMUA" || item.kategori_utama === activeTab;
      const matchSearch =
        !appliedSearch ||
        String(item.nama_barang || "")
          .toLowerCase()
          .includes(appliedSearch);
      return matchCategory && matchSearch;
    });
  }, [masterData, activeTab, appliedSearch]);

  const handleOpenModal = (barang: BarangMaster) => {
    if (!canMutateOnline) {
      toast.error(
        "Pengaturan harga lokal membutuhkan koneksi internet stabil.",
      );
      return;
    }
    setSelectedBarang(barang);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedBarang(null);
  };

  const handleManualRefresh = async () => {
    if (!canMutateOnline) {
      toast.warning("Sedang offline. Menampilkan data harga cache terakhir.");
      return;
    }
    const res = await refetch();
    if (res.isError) {
      toast.error("Gagal menyegarkan data harga");
    } else {
      toast.success("Data harga diperbarui");
    }
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
                Harga Lokal Unit
              </h1>
              {!canMutateOnline && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60">
                  <WifiOff size={11} />
                  Mode Offline
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Kelola harga beli sampah khusus unit sesuai rentang batas bawah
              dan atas dari pusat.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleManualRefresh}
          disabled={isFetching || !canMutateOnline}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw
            size={13}
            className={isFetching ? "animate-spin text-emerald-600" : ""}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Kategori & Pencarian */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter kategori sampah"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-1 rounded-xl"
        >
          {CATEGORIES.map(({ value, label, icon: Icon, dot, activeText }) => {
            const isActive = activeTab === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(value)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-all duration-150 whitespace-nowrap ${isActive
                    ? `bg-white dark:bg-slate-800 ${activeText} font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80`
                    : "border border-transparent text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800/50"
                  }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? dot : "bg-slate-300 dark:bg-slate-600"
                    }`}
                />
                <Icon size={13} className="shrink-0 opacity-85" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Cari nama barang..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all shadow-2xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setAppliedSearch("");
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Tabel Data Harga */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
        {/* Legenda Spektrum Harga */}
        <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Panduan Skala Harga / kg:
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Batas Bawah
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-400">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Harga Sistem
            </span>
            <span className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              Batas Atas
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Harga Lokal Unit
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-12">
                  No
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Jenis Sampah
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kategori
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Batas Bawah
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  Harga Sistem
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Batas Atas
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Harga Lokal
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-24">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {isLoading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3.5 text-center">
                      <div className="h-3.5 w-5 mx-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-3.5 w-40 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-5 w-16 mx-auto bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-5 w-20 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-5 w-20 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-5 w-20 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-5 w-24 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-7 w-16 mx-auto bg-slate-200/70 dark:bg-slate-800 rounded-lg animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-2.5">
                        <PackageX size={20} />
                      </div>
                      <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        Data jenis sampah tidak ditemukan
                      </p>
                      <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Coba ubah kata kunci pencarian atau pilih kategori lain.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData.map((item, index) => {
                  const lokal = lokalMap.get(Number(item.id_barang));
                  const badgeStyle =
                    CATEGORY_BADGES[item.kategori_utama] ||
                    CATEGORY_BADGES.LAINNYA;

                  return (
                    <tr
                      key={item.id_barang}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 text-center text-[12px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                        {item.nama_barang}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium border ${badgeStyle}`}
                        >
                          {item.kategori_utama}
                        </span>
                      </td>

                      {/* Batas Bawah: Amber Pill */}
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                          {formatRupiah(item.batas_bawah)}
                        </span>
                      </td>

                      {/* Harga Sistem / Pusat: Sky Pill */}
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50/80 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">
                          {formatRupiah(item.harga_pusat)}
                        </span>
                      </td>

                      {/* Batas Atas: Indigo Pill */}
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                          {formatRupiah(item.batas_atas)}
                        </span>
                      </td>

                      {/* Harga Lokal Unit: Emerald Pill */}
                      <td className="px-4 py-3 text-right tabular-nums">
                        {lokal ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[12px] font-bold bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/60">
                            {formatRupiah(lokal.harga_lokal)}
                            <span className="text-[10px] font-normal opacity-75 ml-0.5">
                              /kg
                            </span>
                          </span>
                        ) : (
                          <span className="text-[12px] text-slate-400 dark:text-slate-600">
                            Belum diatur
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex justify-center">
                          <button
                            type="button"
                            disabled={!canMutateOnline}
                            onClick={() => handleOpenModal(item)}
                            title={
                              canMutateOnline
                                ? "Atur Harga Lokal"
                                : "Mode Offline - Fitur Terkunci"
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Atur</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Tabel */}
        {!isLoading && filteredData.length > 0 && (
          <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              Menampilkan {filteredData.length} jenis sampah
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {hargaLokalData.length} item memiliki harga lokal
            </p>
          </div>
        )}
      </div>

      <HargaLokalModalView
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        barang={selectedBarang}
        currentLokal={
          lokalMap.get(Number(selectedBarang?.id_barang))?.harga_lokal
        }
      />
    </div>
  );
}
