"use client";

import {
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  User,
  ArrowRight,
} from "lucide-react";

export default function AdjustmentDetailModal({
  adjustment,
  onClose,
  formatRupiah,
  formatTanggal,
}) {
  if (!adjustment) return null;

  const isTambah = adjustment.jenis_aksi === "TAMBAH";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h3 className="text-[14px] font-bold text-slate-900 dark:text-white">
              Detail Penyesuaian
            </h3>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              #ADJ-{adjustment.id_adjustment}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Modal */}
        <div className="p-5 space-y-4">
          {/* Status & Nominal */}
          <div className="p-3.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 flex items-center justify-between">
            {isTambah ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <ArrowUpRight className="w-3.5 h-3.5" />
                Saldo Ditambah
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Saldo Dikurangi
              </span>
            )}

            <p
              className={`text-base font-bold tabular-nums ${
                isTambah
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {isTambah ? "+" : "-"}
              {formatRupiah(adjustment.nominal)}
            </p>
          </div>

          {/* Perbandingan Saldo Lama -> Baru */}
          <div className="p-3.5 rounded-lg border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Saldo Sebelumnya
              </p>
              <p className="mt-0.5 text-[13px] font-medium text-slate-500 dark:text-slate-400 line-through tabular-nums">
                {formatRupiah(adjustment.saldo_lama)}
              </p>
            </div>

            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

            <div className="text-right">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Saldo Setelah Koreksi
              </p>
              <p className="mt-0.5 text-[14px] font-bold text-slate-900 dark:text-white tabular-nums">
                {formatRupiah(adjustment.saldo_baru)}
              </p>
            </div>
          </div>

          {/* Alasan Edit */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Alasan Penyesuaian
            </p>
            <div className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-[12px] text-slate-700 dark:text-slate-300 leading-relaxed">
              {adjustment.alasan_edit || "-"}
            </div>
          </div>

          {/* Metadata Petugas & Waktu */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Petugas Pelaksana</p>
              <p className="mt-0.5 font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {adjustment.petugas?.nama_lengkap || "-"}
                </span>
              </p>
            </div>

            <div>
              <p className="text-slate-500 dark:text-slate-400">Waktu Pencatatan</p>
              <p className="mt-0.5 font-medium text-slate-900 dark:text-white flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{formatTanggal(adjustment.waktu)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}