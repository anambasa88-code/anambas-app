"use client";

import {
  Scale,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
} from "lucide-react";

export default function AdjustmentTableSection({
  data = [],
  isLoading = false,
  isFetching = false,
  onSelectAdjustment,
  formatRupiah,
  formatTanggal,
}) {
  const safeData = Array.isArray(data) ? data : [];

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
      {isLoading ? (
        <div className="p-4 space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/60"
            />
          ))}
        </div>
      ) : safeData.length === 0 ? (
        <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
            <Scale className="w-5 h-5" />
          </div>
          <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
            Saldo Anda sepenuhnya normal
          </p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs">
            Belum ada catatan penyesuaian saldo manual dari petugas unit bank sampah.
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
                <th className="py-3 px-4">ID Log</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Alasan Penyesuaian</th>
                <th className="py-3 px-4 text-right">Nominal</th>
                <th className="py-3 px-4 text-right">Saldo Akhir</th>
                <th className="py-3 px-4 text-right w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-[12px]">
              {safeData.map((item, idx) => {
                const isTambah = item.jenis_aksi === "TAMBAH";

                return (
                  <tr
                    key={item.id_adjustment || idx}
                    onClick={() => onSelectAdjustment?.(item)}
                    className="group cursor-pointer hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    {/* ID Log */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      #ADJ-{item.id_adjustment}
                    </td>

                    {/* Waktu */}
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatTanggal(item.waktu)}
                    </td>

                    {/* Jenis Badge */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isTambah ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <ArrowUpRight className="w-3 h-3" />
                          Penambahan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/40 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                          <ArrowDownLeft className="w-3 h-3" />
                          Pengurangan
                        </span>
                      )}
                    </td>

                    {/* Alasan Ringkas */}
                    <td className="py-3 px-4 max-w-[260px]">
                      <p className="truncate text-slate-700 dark:text-slate-300">
                        {item.alasan_edit || "-"}
                      </p>
                    </td>

                    {/* Nominal Koreksi */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`font-semibold tabular-nums ${
                          isTambah
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isTambah ? "+" : "-"}
                        {formatRupiah(item.nominal)}
                      </span>
                    </td>

                    {/* Saldo Akhir */}
                    <td className="py-3 px-4 text-right whitespace-nowrap font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatRupiah(item.saldo_baru)}
                    </td>

                    {/* Aksi Detail */}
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
    </div>
  );
}