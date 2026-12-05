"use client";

import { useState, useEffect } from "react";
import {
  X,
  AlertTriangle,
  Loader2,
  User,
  ReceiptText,
  ShieldAlert,
  Hash,
  Banknote,
  CheckCircle2,
} from "lucide-react";

const MIN_ALASAN_LENGTH = 15;
const MAX_ALASAN_LENGTH = 250;

const QUICK_REASONS = [
  "Kesalahan input berat atau jenis sampah saat penimbangan",
  "Salah memilih akun nasabah tujuan transaksi",
  "Duplikasi pencatatan transaksi oleh petugas",
];

const formatRupiah = (angka) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(angka) || 0);

export default function CancelTransaksiModal({
  isOpen,
  onClose,
  onConfirm,
  transaction,
  loading: externalLoading = false,
}) {
  const [alasan, setAlasan] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [internalLoading, setInternalLoading] = useState(false);

  const isSubmitting = externalLoading || internalLoading;

  useEffect(() => {
    if (!isOpen) {
      setAlasan("");
      setConfirmed(false);
      return;
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !transaction) return null;

  const transactionId =
    transaction.group_id ||
    transaction.id_setor ||
    transaction.id_tarik ||
    "-";

  const nominalTransaksi =
    transaction.totalGroupRp ??
    (transaction.jenis === "SETOR"
      ? Number(transaction.total_rp || 0)
      : Number(transaction.jumlah_tarik || 0));

  const trimmedLength = alasan.trim().length;
  const remainingChars = Math.max(0, MIN_ALASAN_LENGTH - trimmedLength);
  const isLengthValid = trimmedLength >= MIN_ALASAN_LENGTH;
  const canSubmit = isLengthValid && confirmed && !isSubmitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setInternalLoading(true);
    try {
      await onConfirm(transaction, alasan.trim());
    } finally {
      setInternalLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-[2px] animate-in fade-in duration-150"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        onClick={!isSubmitting ? onClose : undefined}
      />

      <div className="relative w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="h-1 w-9 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200/80 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40">
              <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h2
                id="cancel-modal-title"
                className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight"
              >
                Batalkan Transaksi
              </h2>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
                Tindakan permanen dan tercatat di log audit sistem
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup modal"
            className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Ringkasan Transaksi */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ringkasan Transaksi
                </p>
              </div>

              <div className="divide-y divide-slate-200/60 dark:divide-slate-800/80 text-[12px]">
                <div className="flex items-center justify-between px-3.5 py-2 gap-4">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400 shrink-0">
                    <Hash className="h-3.5 w-3.5 text-slate-400" />
                    ID Transaksi
                  </span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    #{transactionId}
                  </span>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2 gap-4">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400 shrink-0">
                    <ReceiptText className="h-3.5 w-3.5 text-slate-400" />
                    Jenis
                  </span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                    {transaction.jenis || "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2 gap-4">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400 shrink-0">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    Nasabah
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 text-right truncate max-w-[60%]">
                    {transaction.nasabah?.nama_lengkap || "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2 gap-4">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400 shrink-0">
                    <Banknote className="h-3.5 w-3.5 text-slate-400" />
                    Nominal
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatRupiah(nominalTransaksi)}
                  </span>
                </div>
              </div>
            </div>

            {/* Banner Peringatan */}
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 p-3">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[12px] text-amber-800 dark:text-amber-300 leading-relaxed">
                Saldo nasabah terkait akan dikalkulasi ulang secara otomatis dan status transaksi tidak dapat dipulihkan.
              </p>
            </div>

            {/* Input Alasan Ketat */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="alasan-batal"
                  className="text-[12px] font-semibold text-slate-700 dark:text-slate-300"
                >
                  Alasan Pembatalan <span className="text-red-500">*</span>
                </label>
                <span
                  className={`text-[11px] font-medium tabular-nums ${
                    isLengthValid
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400"
                  }`}
                >
                  {trimmedLength}/{MAX_ALASAN_LENGTH} karakter
                </span>
              </div>

              <textarea
                id="alasan-batal"
                required
                rows={3}
                minLength={MIN_ALASAN_LENGTH}
                maxLength={MAX_ALASAN_LENGTH}
                disabled={isSubmitting}
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder={`Tuliskan alasan pembatalan secara spesifik (minimal ${MIN_ALASAN_LENGTH} karakter)...`}
                className="w-full resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-2 text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition disabled:opacity-60"
              />

              {/* Indikator Syarat Karakter Minimal */}
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                {isLengthValid ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3 h-3" />
                    Syarat panjang alasan terpenuhi
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    Wajib diisi minimal{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {MIN_ALASAN_LENGTH} karakter
                    </span>{" "}
                    ({remainingChars} karakter lagi)
                  </span>
                )}
              </div>

              {/* Template Alasan Cepat */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setAlasan(reason)}
                    className="text-left px-2 py-1 rounded-md border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 transition"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            {/* Checkbox Konfirmasi Ketat */}
            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={isSubmitting}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-red-600 focus:ring-red-500/30"
              />
              <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Saya memastikan data pembatalan ini benar dan siap dipertanggungjawabkan dalam audit unit.
              </span>
            </label>
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 px-5 py-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition disabled:opacity-40"
            >
              Tutup
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-600 bg-red-600 hover:bg-red-700 px-3.5 py-1.5 text-[12px] font-medium text-white shadow-2xs transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isSubmitting ? "Memproses..." : "Konfirmasi Pembatalan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}