"use client";

import {
  History,
  ArrowUpRight,
  ArrowDownRight,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";

export default function RiwayatTableSection({
  data = [],
  isLoading = false,
  isFetching = false,
  pagination = { page: 1, limit: 20, total: 0, totalPages: 1 },
  onPageChange,
  onSelectTransaction,
  formatRupiah,
  formatDate,
  formatKg,
}) {
  const safeData = Array.isArray(data) ? data : [];
  const currentPage = Number(pagination?.page) || 1;
  const totalPages = Math.max(1, Number(pagination?.totalPages) || 1);
  const totalItems = Number(pagination?.total) || 0;

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
      {isLoading ? (
        <div className="p-4 space-y-3 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60"
            />
          ))}
        </div>
      ) : safeData.length === 0 ? (
        <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
            <History className="w-5 h-5" />
          </div>
          <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
            Belum ada riwayat transaksi
          </p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs">
            Catatan setoran sampah maupun penarikan saldo akan tampil di sini.
          </p>
        </div>
      ) : (
        <div
          className={`overflow-x-auto transition-opacity ${
            isFetching ? "opacity-60" : "opacity-100"
          }`}
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Ringkasan</th>
                <th className="py-3 px-4">Metode</th>
                <th className="py-3 px-4 text-right">Nominal</th>
                <th className="py-3 px-4 text-right w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-[12px]">
              {safeData.map((item, index) => {
                const isBatal =
                  item.status === "DIBATALKAN" || Boolean(item.alasan_batal);
                const isSetor = item.jenis === "SETOR";
                const detailItems = Array.isArray(item.detail_items)
                  ? item.detail_items
                  : [];
                const totalBeratItem = detailItems.reduce(
                  (acc, cur) => acc + (Number(cur.berat) || 0),
                  0
                );

                return (
                  <tr
                    key={`${item.jenis}-${item.id_setor || item.id || index}`}
                    onClick={() => onSelectTransaction?.(item)}
                    className="group cursor-pointer hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    {/* Waktu */}
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(item.waktu)}
                    </td>

                    {/* Jenis Badge */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isBatal ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/40 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                          <XCircle className="w-3 h-3" />
                          Dibatalkan
                        </span>
                      ) : isSetor ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <ArrowUpRight className="w-3 h-3" />
                          Setor
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                          <ArrowDownRight className="w-3 h-3" />
                          Tarik
                        </span>
                      )}
                    </td>

                    {/* Ringkasan Singkat */}
                    <td className="py-3 px-4 max-w-[260px]">
                      {isSetor ? (
                        <div className="truncate">
                          <span
                            className={`font-medium ${
                              isBatal
                                ? "text-slate-400 line-through"
                                : "text-slate-900 dark:text-white"
                            }`}
                          >
                            {detailItems[0]?.nama_barang_snapshot ||
                              "Setoran Sampah"}
                            {detailItems.length > 1 &&
                              ` +${detailItems.length - 1} item`}
                          </span>
                          {totalBeratItem > 0 && (
                            <span className="ml-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              ({formatKg(totalBeratItem)})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span
                          className={`truncate block ${
                            isBatal
                              ? "text-slate-400 line-through"
                              : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {item.catatan_tarik || "Penarikan saldo tabungan"}
                        </span>
                      )}
                    </td>

                    {/* Metode */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isSetor && item.metode_bayar ? (
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          {item.metode_bayar === "TABUNG"
                            ? "Tabung"
                            : "Jual Langsung"}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          -
                        </span>
                      )}
                    </td>

                    {/* Nominal */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`font-semibold tabular-nums ${
                          isBatal
                            ? "text-slate-400 line-through"
                            : isSetor
                            ? item.metode_bayar === "TABUNG"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-900 dark:text-white"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {isSetor
                          ? `+${formatRupiah(item.total_rp || 0)}`
                          : `-${formatRupiah(item.jumlah_tarik || 0)}`}
                      </span>
                    </td>

                    {/* Aksi Lihat Detail */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:bg-slate-100 dark:group-hover:bg-slate-800 transition-colors">
                        <Eye className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginasi */}
      {!isLoading && safeData.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Halaman <span className="font-semibold text-slate-700 dark:text-slate-300">{currentPage}</span> dari{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages}</span> ({totalItems.toLocaleString("id-ID")} transaksi)
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange?.(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1 || isFetching}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onPageChange?.(Math.min(totalPages, currentPage + 1))
              }
              disabled={currentPage >= totalPages || isFetching}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}