"use client";

import {
  X,
  ArrowUpRight,
  ArrowDownRight,
  XCircle,
  Wallet,
  Banknote,
  Calendar,
} from "lucide-react";

export default function TransactionDetailModal({
  transaction,
  onClose,
  formatRupiah,
  formatDate,
  formatKg,
}) {
  if (!transaction) return null;

  const isBatal =
    transaction.status === "DIBATALKAN" || Boolean(transaction.alasan_batal);
  const isSetor = transaction.jenis === "SETOR";
  const detailItems = Array.isArray(transaction.detail_items)
    ? transaction.detail_items
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h3 className="text-[14px] font-bold text-slate-900 dark:text-white">
              Detail Transaksi
            </h3>
            {isBatal ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                <XCircle className="w-3 h-3" />
                Dibatalkan
              </span>
            ) : isSetor ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <ArrowUpRight className="w-3 h-3" />
                Setor Sampah
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                <ArrowDownRight className="w-3 h-3" />
                Penarikan Dana
              </span>
            )}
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
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Info Meta */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Waktu Transaksi
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-slate-900 dark:text-white flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {formatDate(transaction.waktu)}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isSetor ? "Metode Pembayaran" : "Jenis Mutasi"}
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                {isSetor ? (
                  transaction.metode_bayar === "TABUNG" ? (
                    <>
                      <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Masuk Tabungan</span>
                    </>
                  ) : (
                    <>
                      <Banknote className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Jual Langsung</span>
                    </>
                  )
                ) : (
                  <span>Penarikan Saldo</span>
                )}
              </p>
            </div>
          </div>

          {/* Alasan Batal jika ada */}
          {isBatal && transaction.alasan_batal && (
            <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30">
              <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                Alasan Pembatalan
              </p>
              <p className="text-[12px] text-rose-600 dark:text-rose-400 mt-0.5">
                {transaction.alasan_batal}
              </p>
            </div>
          )}

          {/* Rincian Item Setor atau Catatan Tarik */}
          {isSetor ? (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Rincian Item Sampah ({detailItems.length})
              </p>
              {detailItems.length === 0 ? (
                <p className="text-[12px] text-slate-500 dark:text-slate-400">
                  Tidak ada rincian item.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-800">
                  {detailItems.map((d, idx) => {
                    const subtotal =
                      (Number(d.berat) || 0) * (Number(d.harga_deal) || 0);
                    return (
                      <div
                        key={idx}
                        className="p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[12px] font-semibold text-slate-900 dark:text-white truncate">
                              {d.nama_barang_snapshot || "-"}
                            </p>
                            {d.tipe_setoran && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                                  d.tipe_setoran === "COMMUNITY"
                                    ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                                    : "border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300"
                                }`}
                              >
                                {d.tipe_setoran}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            {formatKg(d.berat)} x {formatRupiah(d.harga_deal)}/kg
                          </p>
                        </div>

                        <p className="text-[12px] font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                          {formatRupiah(subtotal)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Catatan Penarikan
              </p>
              <div className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-[12px] text-slate-700 dark:text-slate-300">
                {transaction.catatan_tarik || "Tidak ada catatan tambahan."}
              </div>
            </div>
          )}

          {/* Total Nominal */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-600 dark:text-slate-400">
              Total Nominal
            </span>
            <span
              className={`text-base font-bold tabular-nums ${
                isBatal
                  ? "text-slate-400 line-through"
                  : isSetor
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {isSetor
                ? formatRupiah(transaction.total_rp || 0)
                : formatRupiah(transaction.jumlah_tarik || 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}