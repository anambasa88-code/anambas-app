"use client";

import type { Dispatch, SetStateAction } from "react";
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Inbox,
  XCircle,
  LockKeyhole,
  Ban,
  CloudCheck,
} from "lucide-react";

import type { DetailTransaksiItem, PaginationMeta } from "@/types/nasabah";
import { formatWaktuWIB, parseDbDate } from "@/utils/date-utils";

interface RiwayatTransaksiSubItem {
  nama_barang_snapshot?: string;
  berat?: number | string;
  tipe_setoran?: string;
  barang?: {
    nama_barang?: string;
    nama?: string;
  };
}

interface RiwayatTransaksiTableProps {
  data?: DetailTransaksiItem[];
  pagination?: PaginationMeta;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  isLoading: boolean;
  isFetching?: boolean;
  isCancelling?: boolean;
  formatRupiah: (amount: number | string | null | undefined) => string;
  onOpenDetail?: (item: DetailTransaksiItem) => void;
  onCancelTransaksi?: (item: DetailTransaksiItem) => void;
}

export default function RiwayatTransaksiTable({
  data = [],
  pagination = { page: 1, limit: 20, total: 0, totalPages: 1 },
  page,
  setPage,
  isLoading,
  isFetching = false,
  isCancelling = false,
  formatRupiah,
  onOpenDetail,
  onCancelTransaksi,
}: RiwayatTransaksiTableProps) {
  const safeData = Array.isArray(data) ? data : [];
  const totalPages = Math.max(1, Number(pagination?.totalPages) || 1);
  const total = Number(pagination?.total) || 0;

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
              <div className="space-y-1">
                <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-2.5 w-8 bg-slate-100 dark:bg-slate-800/70 rounded" />
              </div>
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-14 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-3.5 w-16 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-6 w-14 bg-slate-100 dark:bg-slate-800/70 rounded" />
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
                    "ID Transaksi",
                    "Waktu & Sinkronisasi",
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
                        idx >= 6 ? "text-right" : ""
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
                    ? (item.subItems as RiwayatTransaksiSubItem[])
                    : [];
                  const firstItem = subItems[0];
                  const txId =
                    item.jenis === "SETOR"
                      ? item.group_id || item.id_setor
                      : item.id_tarik;
                  const rowNo =
                    (page - 1) * (pagination.limit || 20) + index + 1;

                  const parsedWaktu = parseDbDate(item.waktu);
                  const isOfflineSynced = Boolean(item.is_offline_sync);

                  return (
                    <tr
                      key={`${txId || "tx"}-${index}`}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* 1. ID Transaksi + No */}
                      <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">
                        <div className="font-mono text-[11.5px] font-medium text-slate-800 dark:text-slate-200">
                          {txId || "-"}
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          #{rowNo}
                        </div>
                      </td>

                      {/* 2. Waktu Transaksi Lapangan & Status Server */}
                      <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">
                        <div className="text-slate-700 dark:text-slate-200 font-medium">
                          {formatWaktuWIB(item.waktu)}
                        </div>
                        {isOfflineSynced && item.synced_at ? (
                          <div
                            title={`Data offline tersinkron dan tersimpan di server pada ${formatWaktuWIB(item.synced_at)}`}
                            className="inline-flex items-center gap-1 text-[10.5px] text-emerald-600 dark:text-emerald-400 mt-0.5"
                          >
                            <CloudCheck className="w-3 h-3 shrink-0" />
                            <span>
                              Tersimpan Server: {formatWaktuWIB(item.synced_at)}
                            </span>
                          </div>
                        ) : (
                          <div
                            title="Data tersimpan di server"
                            className="inline-flex items-center gap-1 text-[10.5px] text-emerald-600/90 dark:text-emerald-400/90 mt-0.5"
                          >
                            <CloudCheck className="w-3 h-3 shrink-0" />
                            <span>Tersimpan Server</span>
                          </div>
                        )}
                      </td>

                      {/* 3. Jenis */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {item.isBatal ? (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-red-600 dark:text-red-400">
                            <XCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400 shrink-0" />
                            <span>Dibatalkan</span>
                          </span>
                        ) : item.jenis === "SETOR" ? (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
                            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Setor</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-amber-600 dark:text-amber-400">
                            <ArrowUpRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span>Tarik</span>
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
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-200">
                            <Wallet className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                            <span>Tabung</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-200">
                            <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Jual Langsung</span>
                          </span>
                        )}
                      </td>

                      {/* 5. Detail */}
                      <td className="px-3.5 py-2.5">
                        {item.jenis === "SETOR" ? (
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[165px]">
                              {firstItem?.nama_barang_snapshot ||
                                firstItem?.barang?.nama_barang ||
                                firstItem?.barang?.nama ||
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
                                "id-ID",
                                { maximumFractionDigits: 2 },
                              )}{" "}
                              kg)
                            </span>

                            {firstItem?.tipe_setoran && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700 text-[11px]">
                                  ·
                                </span>
                                <span
                                  className={`text-[11px] font-medium ${
                                    firstItem.tipe_setoran === "COMMUNITY"
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-sky-600 dark:text-sky-400"
                                  }`}
                                >
                                  {firstItem.tipe_setoran === "COMMUNITY"
                                    ? "Community"
                                    : "Ocean"}
                                </span>
                              </>
                            )}

                            {subItems.length > 1 && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700 text-[11px]">
                                  ·
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onOpenDetail?.(item)}
                                  className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 underline decoration-slate-300 dark:decoration-slate-700 hover:decoration-emerald-500 underline-offset-2 transition-colors cursor-pointer"
                                >
                                  Detail
                                </button>
                              </>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-600 dark:text-slate-300">
                            Penarikan Tunai
                          </span>
                        )}
                      </td>

                      {/* 6. Catatan / Alasan Batal */}
                      <td className="px-3.5 py-2.5 max-w-[150px]">
                        {item.isBatal ? (
                          <span
                            className="text-[11px] text-red-600 dark:text-red-400 truncate block"
                            title={item.alasan_batal || undefined}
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

                      {/* 8. Kolom Aksi */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        {item.isBatal ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
                            <Ban className="w-3 h-3 shrink-0" />
                            <span>Batal</span>
                          </span>
                        ) : (
                          (() => {
                            const selisihJam = !parsedWaktu
                              ? Infinity
                              : (Date.now() - parsedWaktu.getTime()) / 36e5;

                            if (selisihJam > 24) {
                              return (
                                <span
                                  title="Batas waktu pembatalan 24 jam telah berlalu"
                                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500"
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
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50/70 hover:text-red-600 hover:border-red-200/80 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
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
          <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 tabular-nums">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Halaman{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {page}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {totalPages.toLocaleString("id-ID")}
              </span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span>{total.toLocaleString("id-ID")} transaksi</span>
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page <= 1 || isFetching}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              <div className="flex items-center gap-1">
                {(() => {
                  const WINDOW_STEP = 5;
                  const windowIndex = Math.max(
                    0,
                    Math.floor((page - 1) / WINDOW_STEP),
                  );
                  const startPage = windowIndex * WINDOW_STEP + 1;
                  const endPage = Math.min(totalPages, startPage + WINDOW_STEP);

                  const pages: number[] = [];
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
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={page >= totalPages || isFetching}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
                aria-label="Halaman berikutnya"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
