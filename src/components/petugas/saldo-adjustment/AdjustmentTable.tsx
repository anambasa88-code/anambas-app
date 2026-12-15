"use client";

import {
  Scale,
  ArrowUpRight,
  ArrowDownLeft,
  FileSearch,
  CloudCheck,
} from "lucide-react";
import { formatWaktuWIB } from "@/utils/date-utils";
import type { SaldoAdjustmentItem } from "@/types/transaksi";

const formatRupiah = (value: number | string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(value) || 0);

export function AdjustmentTable({
  adjustments,
  page,
  limit,
  appliedSearch,
  isLoading,
  isError,
  errorMessage,
  isOffline,
  onRetry,
}: {
  adjustments: SaldoAdjustmentItem[];
  page: number;
  limit: number;
  appliedSearch: string;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  isOffline: boolean;
  onRetry: () => void;
}) {
  const safeList = Array.isArray(adjustments) ? adjustments : [];

  return (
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
                <td className="py-3.5 px-4 space-y-1.5">
                  <div className="h-3.5 w-28 bg-slate-200/70 dark:bg-slate-800 rounded animate-pulse" />
                  <div className="h-2.5 w-24 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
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
          ) : isError && safeList.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-16 px-4 text-center">
                <div className="flex flex-col items-center justify-center max-w-md mx-auto">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-2.5">
                    <FileSearch size={19} />
                  </div>
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                    {isOffline
                      ? "Data Belum Tersedia Offline"
                      : "Gagal Memuat Data Riwayat"}
                  </p>
                  <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
                    {isOffline
                      ? "Hubungkan perangkat ke internet untuk memuat riwayat koreksi saldo."
                      : errorMessage || "Terjadi kesalahan saat menghubungi server."}
                  </p>
                  {!isOffline && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      Coba Lagi
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ) : safeList.length === 0 ? (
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
            safeList.map((item, index) => {
              const isTambah = item.jenis_aksi === "TAMBAH";
              const nomorUrut = (page - 1) * limit + (index + 1);

              return (
                <tr
                  key={item.id_adjustment ?? index}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-4 text-center font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {nomorUrut}
                  </td>

                  <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                    <div className="text-slate-600 dark:text-slate-400">
                      {formatWaktuWIB(item.waktu)}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                      <CloudCheck className="w-3 h-3 shrink-0" />
                      <span>
                        {item.is_offline_sync && item.synced_at
                          ? `Tersimpan Server: ${formatWaktuWIB(item.synced_at)}`
                          : "Tersimpan di Server"}
                      </span>
                    </div>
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
  );
}
