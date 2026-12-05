"use client";

import {
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Wallet,
  TrendingUp,
  TrendingDown,
  Inbox,
  XCircle,
  LockKeyhole,
  Ban,
} from "lucide-react";

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const formatDate = (dateString) => {
  if (!dateString) return "-";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "-";
  return dateFormatter.format(parsed);
};

export default function RiwayatTransaksiTable({
  data = [],
  pagination = { page: 1, limit: 20, total: 0, totalPages: 1 },
  page,
  setPage,
  isLoading,
  isFetching,
  isCancelling,
  formatRupiah,
  onOpenDetail,
  onCancelTransaksi,
}) {
  const safeData = Array.isArray(data) ? data : [];

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-opacity ${
        isFetching ? "opacity-75" : "opacity-100"
      }`}
    >
      {isLoading ? (
        <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
          <div className="h-9 bg-slate-50 dark:bg-slate-800/60" />
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="px-3.5 py-2.5 flex items-center justify-between gap-4 animate-pulse"
            >
              <div className="h-3 w-6 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-14 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-4 w-16 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-16 bg-slate-100 dark:bg-slate-800/70 rounded" />
            </div>
          ))}
        </div>
      ) : safeData.length === 0 ? (
        <div className="py-14 px-4 flex flex-col items-center justify-center text-center">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center mb-2.5">
            <Inbox className="w-5 h-5 text-slate-400" />
          </div>
          <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
            Belum ada riwayat transaksi
          </p>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm">
            Transaksi setor sampah maupun penarikan tunai pada filter ini akan
            tampil di sini.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800">
                  {[
                    "No",
                    "Tanggal",
                    "Jenis",
                    "Metode",
                    "Detail",
                    "Catatan",
                    "Jumlah",
                    "Aksi",
                  ].map((header, idx) => (
                    <th
                      key={header}
                      className={`px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-tight whitespace-nowrap ${
                        idx === 0
                          ? "text-center w-10"
                          : idx >= 6
                            ? "text-right"
                            : ""
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[12px]">
                {safeData.map((item, index) => {
                  const subItems = Array.isArray(item.subItems)
                    ? item.subItems
                    : [];
                  const firstItem = subItems[0];

                  return (
                    <tr
                      key={`${
                        item.group_id || item.id_setor || item.id_tarik
                      }-${index}`}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* 1. No */}
                      <td className="px-3.5 py-2.5 text-center tabular-nums text-slate-400">
                        {(page - 1) * 20 + index + 1}
                      </td>

                      {/* 2. Tanggal */}
                      <td className="px-3.5 py-2.5 tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatDate(item.waktu)}
                      </td>

                      {/* 3. Jenis */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {item.isBatal ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-red-50/80 text-red-600 border border-red-200/70 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900/50">
                            <XCircle className="w-3 h-3" /> Dibatalkan
                          </span>
                        ) : item.jenis === "SETOR" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50/80 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/50">
                            <TrendingUp className="w-3 h-3" /> Setor
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50/80 text-amber-700 border border-amber-200/70 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50">
                            <TrendingDown className="w-3 h-3" /> Tarik
                          </span>
                        )}
                      </td>

                      {/* 4. Metode */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {item.isBatal ||
                        item.jenis === "TARIK" ||
                        !item.metode_bayar ? (
                          <span className="text-slate-400">-</span>
                        ) : item.metode_bayar === "TABUNG" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50/70 text-[#059669] border border-emerald-200/70 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/50">
                            <Wallet className="w-3 h-3" /> Tabung
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-teal-50/70 text-teal-700 border border-teal-200/70 dark:bg-teal-950/30 dark:text-teal-300 dark:border-teal-900/50">
                            <DollarSign className="w-3 h-3" /> Jual Langsung
                          </span>
                        )}
                      </td>

                      {/* 5. Detail */}
                      <td className="px-3.5 py-2.5">
                        {item.jenis === "SETOR" ? (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                              {firstItem?.nama_barang_snapshot ||
                                firstItem?.barang?.nama_barang ||
                                "Sampah"}
                              {subItems.length > 1 && (
                                <span className="text-slate-400 ml-1 tabular-nums">
                                  +{subItems.length - 1}
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              (
                              {Number(firstItem?.berat || 0).toLocaleString(
                                "id-ID"
                              )}{" "}
                              kg)
                            </span>
                            {firstItem?.tipe_setoran && (
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-medium border ${
                                  firstItem.tipe_setoran === "COMMUNITY"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                                    : "bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900"
                                }`}
                              >
                                {firstItem.tipe_setoran === "COMMUNITY"
                                  ? "COMM"
                                  : "OCEAN"}
                              </span>
                            )}
                            {subItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onOpenDetail(item)}
                                className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                              >
                                Detail
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">
                            Penarikan Tunai
                          </span>
                        )}
                      </td>

                      {/* 6. Catatan / Alasan Batal */}
                      <td className="px-3.5 py-2.5 max-w-[150px]">
                        {item.isBatal ? (
                          <span
                            className="text-[11px] text-red-600 dark:text-red-400 truncate block"
                            title={item.alasan_batal}
                          >
                            Batal: {item.alasan_batal}
                          </span>
                        ) : (
                          (() => {
                            const catatan =
                              item.jenis === "TARIK"
                                ? item.catatan_tarik
                                : item.catatan_petugas;
                            return catatan ? (
                              <span
                                className="text-[11px] text-slate-500 dark:text-slate-400 truncate block"
                                title={catatan}
                              >
                                {catatan}
                              </span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            );
                          })()
                        )}
                      </td>

                      {/* 7. Jumlah Nominal */}
                      <td className="px-3.5 py-2.5 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            item.isBatal
                              ? "text-slate-400 line-through"
                              : item.jenis === "TARIK"
                                ? "text-red-600 dark:text-red-400"
                                : item.metode_bayar === "TABUNG"
                                  ? "text-[#059669] dark:text-emerald-400"
                                  : "text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {item.jenis === "SETOR" ? "+" : "-"}
                          {formatRupiah(item.totalGroupRp)}
                        </span>
                      </td>

                      {/* 8. Kolom Aksi — Terkunci jika > 24 jam */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        {item.isBatal ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                            <Ban className="w-3 h-3 shrink-0" />
                            <span>Batal</span>
                          </span>
                        ) : (
                          (() => {
                            const waktuMs = new Date(item.waktu).getTime();
                            const selisihJam = Number.isNaN(waktuMs)
                              ? Infinity
                              : (Date.now() - waktuMs) / 36e5;

                            if (selisihJam > 24) {
                              return (
                                <span
                                  title="Batas waktu pembatalan 24 jam telah berlalu"
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500"
                                >
                                  <LockKeyhole className="w-3 h-3 shrink-0" />
                                  <span>Terkunci</span>
                                </span>
                              );
                            }

                            return (
                              <button
                                type="button"
                                onClick={() => onCancelTransaksi?.(item)}
                                disabled={isCancelling}
                                title="Batalkan Transaksi"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50/70 hover:text-red-600 hover:border-red-200/80 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-50 transition-colors shadow-2xs"
                              >
                                <XCircle className="w-3 h-3 text-red-500 dark:text-red-400 shrink-0" />
                                <span>Batal</span>
                              </button>
                            );
                          })()
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between tabular-nums">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Halaman{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {pagination.page}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {pagination.totalPages || 1}
              </span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-700">
                |
              </span>
              <span>
                {Number(pagination.total || 0).toLocaleString("id-ID")}{" "}
                transaksi
              </span>
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page <= 1 || isFetching}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => setPage((prev) => prev + 1)}
                disabled={page >= (pagination.totalPages || 1) || isFetching}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs"
                aria-label="Halaman berikutnya"
              >
                Berikutnya
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}