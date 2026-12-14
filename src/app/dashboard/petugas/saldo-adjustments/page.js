"use client";

import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Scale,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  X,
  FileSearch,
} from "lucide-react";
import { toast } from "sonner";

const LIMIT = 10;

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatTanggal = (dateString) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function RiwayatKoreksiPage() {
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Debounce input pencarian 450ms agar tidak membebani server
  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      setAppliedSearch((prev) => {
        if (prev !== trimmed) setPage(1);
        return trimmed;
      });
    }, 450);

    return () => clearTimeout(handler);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["riwayat-koreksi-saldo", page, appliedSearch],
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
    queryFn: async ({ signal }) => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";

      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
        search: appliedSearch,
      });

      const res = await fetch(
        `/api/management/edit-saldo?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        }
      );

      // Guard agar tidak crash "Unexpected token '<'" jika server merespons halaman HTML (404 / redirect)
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          res.status === 404
            ? "Endpoint /api/management/edit-saldo tidak ditemukan (404)."
            : "Sesi berakhir atau server mengembalikan respons tidak valid."
        );
      }

      const result = await res.json();
      if (!res.ok) {
        throw new Error(
          result.error || "Gagal mengambil riwayat koreksi saldo"
        );
      }

      return {
        adjustments: Array.isArray(result.data) ? result.data : [],
        pagination: {
          totalPages: Number(result.pagination?.totalPages) || 1,
          totalData: Number(result.pagination?.totalData) || 0,
        },
      };
    },
  });

  const adjustments = Array.isArray(data?.adjustments) ? data.adjustments : [];
  const pagination = data?.pagination || { totalPages: 1, totalData: 0 };
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const handleManualRefresh = async () => {
    const res = await refetch();
    if (res.isError) {
      toast.error(res.error?.message || "Gagal menyegarkan data");
    } else {
      toast.success("Data riwayat koreksi diperbarui");
    }
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Riwayat Koreksi Saldo
            </h1>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Catatan audit penyesuaian saldo tabungan nasabah di unit Anda.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleManualRefresh}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
        >
          <RefreshCw
            size={13}
            className={isFetching ? "animate-spin text-emerald-600" : ""}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Bar Kontrol & Pencarian */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-xl shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Cari nama nasabah atau username..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-lg text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setAppliedSearch("");
                setPage(1);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
          <span>Total Catatan:</span>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200">
            {pagination.totalData.toLocaleString("id-ID")} catatan
          </span>
        </div>
      </div>

      {/* Tabel Utama */}
      <div
        className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs transition-opacity ${
          isFetching ? "opacity-75" : "opacity-100"
        }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-12">
                  No
                </th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Waktu
                </th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nasabah
                </th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Jenis Aksi
                </th>
                <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nominal Koreksi
                </th>
                <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Perubahan Saldo
                </th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Alasan Koreksi
                </th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Petugas
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[12px]">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="py-3.5 px-4 text-center">
                      <div className="h-3.5 w-5 mx-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-28 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4 space-y-1.5">
                      <div className="h-3.5 w-32 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                      <div className="h-2.5 w-20 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-16 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 w-24 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <div className="h-3 w-24 ml-auto bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
                      <div className="h-3.5 w-28 ml-auto bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-36 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-24 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="py-16 px-4 text-center">
                    <div className="flex flex-col items-center justify-center max-w-md mx-auto">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-2.5">
                        <FileSearch size={19} />
                      </div>
                      <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                        Gagal Memuat Data Riwayat
                      </p>
                      <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
                        {error?.message ||
                          "Terjadi kesalahan saat menghubungi server."}
                      </p>
                      <button
                        type="button"
                        onClick={handleManualRefresh}
                        className="mt-3 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        Coba Lagi
                      </button>
                    </div>
                  </td>
                </tr>
              ) : adjustments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 px-4 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-2.5">
                        <Scale size={19} />
                      </div>
                      <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        Belum ada riwayat koreksi saldo
                      </p>
                      <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {appliedSearch
                          ? `Tidak ditemukan hasil untuk kata kunci "${appliedSearch}".`
                          : "Seluruh catatan penyesuaian saldo nasabah akan muncul di sini."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                adjustments.map((item, index) => {
                  const isTambah = item.jenis_aksi === "TAMBAH";
                  const nomorUrut = (page - 1) * LIMIT + (index + 1);

                  return (
                    <tr
                      key={item.id_adjustment ?? index}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {nomorUrut}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatTanggal(item.waktu)}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {item.nasabah?.nama_lengkap || "-"}
                        </div>
                        {item.nasabah?.nickname && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            @{item.nasabah.nickname}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                            isTambah
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isTambah ? (
                            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <ArrowDownLeft className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                          )}
                          <span>{isTambah ? "Tambah" : "Kurang"}</span>
                        </span>
                      </td>

                      <td
                        className={`py-3.5 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                          isTambah
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isTambah ? "+" : "-"} {formatRupiah(item.nominal)}
                      </td>

                      <td className="py-3.5 px-4 text-right text-[11px] tabular-nums whitespace-nowrap">
                        <div className="text-slate-500 dark:text-slate-400">
                          Awal: {formatRupiah(item.saldo_lama)}
                        </div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                          Akhir: {formatRupiah(item.saldo_baru)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs break-words text-slate-600 dark:text-slate-300">
                        {item.alasan_edit || "-"}
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {item.petugas?.nama_lengkap || "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Paginasi (Sliding Window 1-6 -> 6-11 -> 11-16) */}
        {!isLoading && !isError && adjustments.length > 0 && (
          <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              Halaman{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {page}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {totalPages.toLocaleString("id-ID")}
              </span>
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page <= 1 || isFetching}
                aria-label="Halaman sebelumnya"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              <div className="flex items-center gap-1">
                {(() => {
                  const WINDOW_STEP = 5;
                  const windowIndex = Math.max(
                    0,
                    Math.floor((page - 1) / WINDOW_STEP)
                  );
                  const startPage = windowIndex * WINDOW_STEP + 1;
                  const endPage = Math.min(totalPages, startPage + WINDOW_STEP);

                  const pages = [];
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(i);
                  }

                  return pages.map((item) => {
                    const isActive = item === page;
                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={isFetching}
                        onClick={() => setPage(item)}
                        className={`min-w-[26px] h-6 px-1.5 rounded-md text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                          isActive
                            ? "bg-emerald-600 text-white border border-emerald-600 shadow-2xs"
                            : "bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  });
                })()}
              </div>

              <button
                type="button"
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={page >= totalPages || isFetching}
                aria-label="Halaman berikutnya"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
