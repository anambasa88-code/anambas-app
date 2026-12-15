"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  XCircle,
  LockKeyhole,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  CloudCheck,
} from "lucide-react";

import type { TransaksiItem } from "@/types/transaksi";
import { formatWaktuWIB, parseDbDate } from "@/utils/date-utils";

interface TransaksiPagination {
  total?: number;
  limit?: number;
  page?: number;
  totalPages?: number;
}

interface TransaksiTableProps {
  data?: TransaksiItem[];
  loading: boolean;
  isFetching?: boolean;
  page?: number;
  pagination?: TransaksiPagination;
  onPageChange?: Dispatch<SetStateAction<number>>;
  onOpenModal?: (transaksi: TransaksiItem) => void;
  onCancelTransaksi?: (transaksi: TransaksiItem) => void;
  formatRupiah: (amount: number | string | null | undefined) => string;
}

function JenisMetodeCell({
  jenis,
  metode,
  isBatal,
}: {
  jenis: string;
  metode?: string | null;
  isBatal: boolean;
}) {
  if (isBatal) {
    return (
      <div className="flex flex-col items-end gap-0.5">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-red-600 dark:text-red-400">
          <XCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400 shrink-0" />
          <span>Dibatalkan</span>
        </span>
        <span className="text-[11px] text-slate-400">
          {jenis === "SETOR" ? "Setor" : "Tarik"}
        </span>
      </div>
    );
  }

  const isSetor = jenis === "SETOR";

  return (
    <div className="flex flex-col items-end gap-0.5">
      <span
        className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
          isSetor
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-amber-600 dark:text-amber-400"
        }`}
      >
        {isSetor ? (
          <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        ) : (
          <TrendingDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        )}
        <span>{isSetor ? "Setor" : "Tarik"}</span>
      </span>

      {isSetor && metode && (
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {metode === "TABUNG" ? "Tabung" : "Jual Langsung"}
        </span>
      )}
    </div>
  );
}

function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              {[
                "ID",
                "Waktu & Petugas",
                "Nasabah",
                "Rincian & Catatan",
                "Nominal",
                "Tipe",
                "Aksi",
              ].map((h, i) => (
                <th
                  key={h}
                  className={`px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${
                    i >= 4 ? "text-right" : ""
                  }`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className="animate-pulse">
                <td className="px-3.5 py-3 space-y-1">
                  <div className="h-3 w-14 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-8 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3.5 py-3 space-y-1">
                  <div className="h-3 w-28 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3.5 py-3 space-y-1">
                  <div className="h-3.5 w-28 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-16 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3.5 py-3 space-y-1">
                  <div className="h-3.5 w-36 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3.5 py-3">
                  <div className="h-4 w-24 rounded bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                </td>
                <td className="px-3.5 py-3 space-y-1">
                  <div className="h-3.5 w-14 rounded bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                  <div className="h-2.5 w-16 rounded bg-slate-100 dark:bg-slate-800/60 ml-auto" />
                </td>
                <td className="px-3.5 py-3">
                  <div className="h-6 w-14 rounded-lg bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function TransaksiTable({
  data,
  loading,
  isFetching = false,
  page = 1,
  pagination = { total: 0, limit: 10 },
  onPageChange,
  onOpenModal,
  onCancelTransaksi,
  formatRupiah,
}: TransaksiTableProps) {
  const [expandedPetugasKey, setExpandedPetugasKey] = useState<string | number | null>(null);

  const safeData = Array.isArray(data) ? data : [];
  const limit = Number(pagination?.limit) || 10;
  const total = Number(pagination?.total) || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (loading) {
    return <TableSkeleton rows={Math.min(limit, 8)} />;
  }

  if (safeData.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="py-14 px-4 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center mb-2.5">
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
            Tidak ada transaksi ditemukan
          </p>
          <p className="text-[12px] text-slate-400 mt-0.5 max-w-xs">
            Ubah kriteria pencarian atau rentang tanggal pada filter di atas
            untuk melihat riwayat transaksi.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-opacity ${
        isFetching ? "opacity-75" : "opacity-100"
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap w-[90px]">
                ID
              </th>
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                Waktu & Petugas
              </th>
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                Nasabah
              </th>
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                Rincian & Catatan
              </th>
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap text-right">
                Nominal
              </th>
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap text-right w-[125px]">
                Tipe
              </th>
              <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap text-right w-[90px]">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {safeData.map((t, idx) => {
              const isBatal =
                t.status === "DIBATALKAN" || Boolean(t.alasan_batal);
              const subItems = Array.isArray(t.subItems) ? t.subItems : [];
              const rowKey = t.group_id || t.id_setor || t.id_tarik || idx;
              const nomorUrut = (page - 1) * limit + idx + 1;
              const catatan =
                t.jenis === "TARIK" ? t.catatan_tarik : t.catatan_petugas;
              const nasabahId =
                t.nasabah?.id_user || t.nasabah_id || t.id_nasabah || t.id_user;

              const namaPetugas = t.petugas?.nama_lengkap || "-";
              const isPetugasExpanded = expandedPetugasKey === rowKey;
              const parsedWaktu = parseDbDate(t.waktu);
              const isOfflineSynced = Boolean(t.is_offline_sync);

              return (
                <tr
                  key={rowKey}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* 1. Nomor & ID */}
                  <td className="px-3.5 py-3 align-middle whitespace-nowrap">
                    <div className="flex flex-col items-start gap-0.5">
                      <span className="text-[11px] font-mono font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                        #{t.group_id || t.id_setor || t.id_tarik}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        No. {nomorUrut}
                      </span>
                    </div>
                  </td>

                  {/* 2. Waktu Lapangan, Status Server & Petugas */}
                  <td className="px-3.5 py-3 align-middle">
                    <p className="text-[11.5px] font-medium text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                      {formatWaktuWIB(t.waktu)}
                    </p>
                    {isOfflineSynced && t.synced_at ? (
                      <div
                        title={`Data offline tersinkron dan tersimpan di server pada ${formatWaktuWIB(t.synced_at)}`}
                        className="inline-flex items-center gap-1 text-[10.5px] text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums whitespace-nowrap"
                      >
                        <CloudCheck className="w-3 h-3 shrink-0" />
                        <span>
                          Tersimpan Server: {formatWaktuWIB(t.synced_at)}
                        </span>
                      </div>
                    ) : (
                      <div
                        title="Data tersimpan di server"
                        className="inline-flex items-center gap-1 text-[10.5px] text-emerald-600/90 dark:text-emerald-400/90 mt-0.5 whitespace-nowrap"
                      >
                        <CloudCheck className="w-3 h-3 shrink-0" />
                        <span>Tersimpan Server</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPetugasKey((prev) =>
                          prev === rowKey ? null : rowKey,
                        )
                      }
                      title={`Petugas: ${namaPetugas} (klik untuk ${isPetugasExpanded ? "ringkas" : "lihat lengkap"})`}
                      className={`block text-left text-[10.5px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 mt-0.5 transition-colors cursor-pointer ${
                        isPetugasExpanded
                          ? "whitespace-normal break-words max-w-[210px]"
                          : "truncate max-w-[175px]"
                      }`}
                    >
                      Petugas: {namaPetugas}
                    </button>
                  </td>

                  {/* 3. Nasabah */}
                  <td className="px-3.5 py-3 align-middle max-w-[180px]">
                    {nasabahId ? (
                      <Link
                        href={`/dashboard/petugas/detail-nasabah/${nasabahId}`}
                        title={`Lihat detail ${t.nasabah?.nama_lengkap || "nasabah"}`}
                        className="group inline-flex items-center gap-1 max-w-full text-[12px] font-semibold text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      >
                        <span className="truncate underline-offset-2 group-hover:underline">
                          {t.nasabah?.nama_lengkap || "-"}
                        </span>
                        <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    ) : (
                      <p
                        className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 truncate"
                        title={t.nasabah?.nama_lengkap}
                      >
                        {t.nasabah?.nama_lengkap || "-"}
                      </p>
                    )}
                    {t.nasabah?.nickname && (
                      <p className="text-[11px] text-slate-400 truncate">
                        @{t.nasabah.nickname}
                      </p>
                    )}
                  </td>

                  {/* 4. Rincian & Catatan */}
                  <td className="px-3.5 py-3 align-middle max-w-[240px]">
                    {t.jenis === "SETOR" ? (
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span
                          className="text-[12px] font-medium text-slate-700 dark:text-slate-200 truncate"
                          title={subItems[0]?.nama_barang_snapshot}
                        >
                          {subItems[0]?.nama_barang_snapshot || "-"}
                        </span>
                        {subItems.length > 0 && (
                          <>
                            <span className="text-slate-300 dark:text-slate-700 text-[11px] shrink-0">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenModal?.(t)}
                              className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline decoration-slate-300 dark:decoration-slate-700 hover:decoration-emerald-500 underline-offset-2 transition-colors tabular-nums shrink-0 cursor-pointer"
                            >
                              {subItems.length} item
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <span className="text-[12px] font-medium text-slate-700 dark:text-slate-200">
                        Penarikan Tunai
                      </span>
                    )}

                    {/* Baris Catatan / Alasan Batal */}
                    {isBatal ? (
                      <p
                        className="text-[11px] text-red-600 dark:text-red-400 truncate mt-0.5"
                        title={`Batal: ${t.alasan_batal}`}
                      >
                        Batal: {t.alasan_batal}
                      </p>
                    ) : catatan ? (
                      <p
                        className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5"
                        title={catatan}
                      >
                        {catatan}
                      </p>
                    ) : null}
                  </td>

                  {/* 5. Nominal */}
                  <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap">
                    <p
                      className={`text-[12px] font-bold tabular-nums ${
                        isBatal
                          ? "text-slate-400 line-through"
                          : t.jenis === "TARIK"
                            ? "text-red-600 dark:text-red-400"
                            : t.metode_bayar === "TABUNG"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {t.jenis === "SETOR" ? "+" : "-"}
                      {formatRupiah(t.totalGroupRp)}
                    </p>
                  </td>

                  {/* 6. Tipe & Metode */}
                  <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap">
                    <JenisMetodeCell
                      jenis={t.jenis}
                      metode={t.metode_bayar}
                      isBatal={isBatal}
                    />
                  </td>

                  {/* 7. Aksi Minimalis */}
                  <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap">
                    {isBatal ? (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        -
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
                            onClick={() => onCancelTransaksi?.(t)}
                            title="Batalkan Transaksi"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50/70 hover:text-red-600 hover:border-red-200/80 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors shadow-2xs cursor-pointer"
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

      {/* Pagination (Sliding Window 1-6, klik 6 -> 6-11, dst.) */}
      <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Halaman{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {page}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {totalPages.toLocaleString("id-ID")}
          </span>
          <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
          <span>{total.toLocaleString("id-ID")} transaksi</span>
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange?.((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || isFetching}
            aria-label="Halaman sebelumnya"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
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
                    onClick={() => onPageChange?.(item)}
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
            onClick={() => onPageChange?.((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || isFetching}
            aria-label="Halaman berikutnya"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
          >
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
