"use client";

import { useEffect } from "react";
import {
  X,
  Receipt,
  ArrowUpRight,
  Waves,
  User,
  Wallet,
  Scale,
  XCircle,
} from "lucide-react";

export default function DetailTransaksiModal({
  isOpen,
  onClose,
  transaction,
  formatRupiah,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !transaction) return null;

  const subItems = Array.isArray(transaction.subItems)
    ? transaction.subItems
    : [];
  const isBatal =
    transaction.status === "DIBATALKAN" || Boolean(transaction.alasan_batal);
  const transactionId =
    transaction.group_id ||
    transaction.id_setor ||
    transaction.id_tarik ||
    "-";

  const totalBerat = subItems.reduce(
    (acc, item) => acc + (Number(item?.berat) || 0),
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-[2px] animate-in fade-in duration-150"
    >
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="h-1 w-9 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="shrink-0 flex items-start justify-between px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="detail-modal-title"
                  className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  Rincian Setoran Sampah
                </h2>
                <span className="text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 px-2 py-0.5 rounded-md tabular-nums">
                  #{transactionId}
                </span>
                {isBatal && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-red-200/80 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-[10px] font-medium text-red-600 dark:text-red-400">
                    <XCircle className="w-3 h-3" />
                    Dibatalkan
                  </span>
                )}
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {subItems.length} jenis sampah · Total berat{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {totalBerat.toLocaleString("id-ID", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  kg
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metadata Bar Nasabah & Metode */}
        <div className="shrink-0 px-5 py-2.5 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
              {transaction.nasabah?.nama_lengkap || "-"}
            </span>
          </div>

          {transaction.metode_bayar && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 shrink-0">
              <Wallet className="w-3 h-3 text-sky-600 dark:text-sky-400" />
              {transaction.metode_bayar === "TABUNG"
                ? "Masuk Tabungan"
                : "Jual Langsung"}
            </span>
          )}
        </div>

        {/* Daftar Item Sampah */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {subItems.map((item, idx) => {
            const berat = Number(item?.berat) || 0;
            const harga = Number(item?.harga_deal) || 0;
            const subtotal =
              Number(item?.subtotal_rp ?? item?.total_rp) || berat * harga;
            const isCommunity = item?.tipe_setoran === "COMMUNITY";

            return (
              <div
                key={item?.id || idx}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      isCommunity
                        ? "bg-emerald-50/70 border-emerald-200/80 text-emerald-600 dark:bg-emerald-950/30 dark:border-emerald-900/60 dark:text-emerald-400"
                        : "bg-sky-50/70 border-sky-200/80 text-sky-600 dark:bg-sky-950/30 dark:border-sky-900/60 dark:text-sky-400"
                    }`}
                  >
                    {isCommunity ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <Waves className="w-3.5 h-3.5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {item?.nama_barang_snapshot || "Sampah"}
                      </p>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-medium border ${
                          isCommunity
                            ? "bg-emerald-50/60 border-emerald-200/70 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900/60 dark:text-emerald-400"
                            : "bg-sky-50/60 border-sky-200/70 text-sky-700 dark:bg-sky-950/30 dark:border-sky-900/60 dark:text-sky-400"
                        }`}
                      >
                        {isCommunity ? "Community" : "Ocean"}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {berat.toLocaleString("id-ID", {
                        maximumFractionDigits: 2,
                      })}{" "}
                      kg × {formatRupiah(harga)}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                    {formatRupiah(subtotal)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Summary */}
        <div className="shrink-0 px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Scale className="w-3 h-3" />
                Total Berat
              </p>
              <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 tabular-nums mt-0.5">
                {totalBerat.toLocaleString("id-ID", {
                  maximumFractionDigits: 2,
                })}{" "}
                kg
              </p>
            </div>

            <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total Nilai Setoran
              </p>
              <p
                className={`text-[15px] font-bold tabular-nums mt-0.5 ${
                  isBatal
                    ? "text-slate-400 line-through"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {formatRupiah(transaction.totalGroupRp)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[12px] font-medium text-slate-700 dark:text-slate-200 shadow-2xs transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}