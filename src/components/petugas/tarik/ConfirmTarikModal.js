"use client";

import { useEffect } from "react";
import {
  X,
  AlertCircle,
  User,
  ArrowDownCircle,
  FileText,
  Loader2,
  ShieldAlert,
} from "lucide-react";

const formatRp = (num) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

export default function ConfirmTarikModal({
  isOpen,
  onClose,
  onConfirm,
  data,
  loading,
}) {
  // Tutup modal dengan tombol Escape jika tidak sedang memproses
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen || !data) return null;

  const saldoAwal = Number(data.saldo_nasabah || 0);
  const jumlahTarik = Number(data.jumlah_tarik || 0);
  const sisaSaldo = saldoAwal - jumlahTarik;
  const isSaldoCukup = sisaSaldo >= 0 && jumlahTarik > 0;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* ── Header ── */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
              <ArrowDownCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight">
                Konfirmasi Penarikan Dana
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Periksa kembali nominal sebelum pencairan dicatat
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="p-5 space-y-4">
          {/* Highlight Nominal Pencairan */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 text-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Dana Tunai Dicairkan
            </span>
            <p className="text-[28px] font-bold text-slate-900 dark:text-white tabular-nums tracking-tight mt-1">
              {formatRp(jumlahTarik)}
            </p>
          </div>

          {/* Detail Mutasi Rekening */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-[12px]">
            {/* Penerima */}
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Nasabah
              </span>
              <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[210px]">
                {data.nasabah_name || "-"}
              </span>
            </div>

            {/* Saldo Awal */}
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-slate-500 dark:text-slate-400">
                Saldo Awal
              </span>
              <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                {formatRp(saldoAwal)}
              </span>
            </div>

            {/* Potongan Penarikan */}
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-slate-500 dark:text-slate-400">
                Nominal Penarikan
              </span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                - {formatRp(jumlahTarik)}
              </span>
            </div>

            {/* Sisa Saldo Akhir */}
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/50 dark:bg-slate-800/30">
              <span className="font-semibold text-slate-900 dark:text-white">
                Sisa Saldo Akhir
              </span>
              <span
                className={`font-bold tabular-nums ${
                  isSaldoCukup
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {formatRp(sisaSaldo)}
              </span>
            </div>
          </div>

          {/* Catatan Transaksi (jika diisi) */}
          {data.catatan_tarik && (
            <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                <FileText className="w-3 h-3" />
                Catatan Transaksi
              </div>
              <p className="text-[12px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {data.catatan_tarik}
              </p>
            </div>
          )}

          {/* Banner Peringatan Tunggal */}
          {!isSaldoCukup ? (
            <div className="rounded-lg border border-red-200/80 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <p className="font-semibold text-red-800 dark:text-red-300">
                  Saldo Tidak Mencukupi
                </p>
                <p className="text-red-600 dark:text-red-400 mt-0.5">
                  Nominal penarikan melebihi saldo aktif nasabah. Transaksi
                  tidak dapat dilanjutkan.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                Pastikan uang tunai sebesar{" "}
                <span className="font-semibold tabular-nums">
                  {formatRp(jumlahTarik)}
                </span>{" "}
                telah diserahkan secara fisik kepada nasabah sebelum menekan
                tombol konfirmasi.
              </p>
            </div>
          )}
        </div>

        {/* ── Footer Actions ── */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading || !isSaldoCukup}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-medium transition-colors shadow-2xs disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:border-slate-200 dark:disabled:border-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <ArrowDownCircle className="w-3.5 h-3.5" />
                Ya, Cairkan Dana
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}