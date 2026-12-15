"use client";

import { Edit3, Search, LayoutGrid, Recycle, Wrench, FileText, Package, Layers, PackageX, X, } from "lucide-react";
import type { BarangMaster, CategoryTabConfig, HargaLokalItem, } from "@/types/transaksi";

const CATEGORIES: CategoryTabConfig[] = [
  { value: "SEMUA", label: "Semua", icon: LayoutGrid },
  { value: "PLASTIK", label: "Plastik", icon: Recycle },
  { value: "KERTAS", label: "Kertas", icon: FileText },
  { value: "LOGAM", label: "Logam", icon: Wrench },
  { value: "CAMPURAN", label: "Campuran", icon: Package },
  { value: "LAINNYA", label: "Lainnya", icon: Layers },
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

export default function HargaLokalTable({
  items,
  lokalMap,
  totalLokalCount,
  isLoading,
  canMutateOnline,
  activeTab,
  onTabChange,
  searchInput,
  onSearchChange,
  onClearSearch,
  onSelectBarang,
}: {
  items: BarangMaster[];
  lokalMap: Map<number, HargaLokalItem>;
  totalLokalCount: number;
  isLoading: boolean;
  canMutateOnline: boolean;
  activeTab: string;
  onTabChange: (tab: string) => void;
  searchInput: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  onSelectBarang: (barang: BarangMaster) => void;
}) {
  const safeItems = Array.isArray(items) ? items : [];

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter kategori sampah"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-1 rounded-xl"
        >
          {CATEGORIES.map(({ value, label, icon: Icon }) => {
            const isActive = activeTab === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(value)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80"
                    : "border border-transparent text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800/50"
                }`}
              >
                <Icon size={13} className="shrink-0 opacity-80" />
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
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all shadow-2xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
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
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Batas Bawah
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Harga Sistem
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Batas Atas
                </th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Harga Lokal /kg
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
                      <div className="h-3.5 w-20 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-3.5 w-20 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-3.5 w-20 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-3.5 w-24 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="h-7 w-16 mx-auto bg-slate-200/70 dark:bg-slate-800 rounded-lg animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : safeItems.length === 0 ? (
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
                safeItems.map((item, index) => {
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
                      <td className="px-4 py-3 text-right text-[12px] text-slate-600 dark:text-slate-400 tabular-nums">
                        {formatRupiah(item.batas_bawah)}
                      </td>
                      <td className="px-4 py-3 text-right text-[12px] font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatRupiah(item.harga_pusat)}
                      </td>
                      <td className="px-4 py-3 text-right text-[12px] text-slate-600 dark:text-slate-400 tabular-nums">
                        {formatRupiah(item.batas_atas)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right text-[12px] tabular-nums ${
                          lokal
                            ? "font-semibold text-emerald-700 dark:text-emerald-400"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        {lokal ? formatRupiah(lokal.harga_lokal) : "Belum diatur"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          disabled={!canMutateOnline}
                          onClick={() => onSelectBarang(item)}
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
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && safeItems.length > 0 && (
          <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              Menampilkan {safeItems.length} jenis sampah
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {totalLokalCount} item memiliki harga lokal
            </p>
          </div>
        )}
      </div>
    </>
  );
}
