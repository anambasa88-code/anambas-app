"use client";

import {
  X,
  User,
  Wallet,
  ClipboardList,
  Save,
  AlertTriangle,
  MessageSquare,
  Tag,
} from "lucide-react";

const PRICE_TYPE_BADGE = {
  SISTEM: {
    label: "Harga Sistem",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700",
  },
  LOKAL: {
    label: "Harga Lokal",
    className:
      "bg-sky-50/90 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400 border-sky-200/80 dark:border-sky-800/60",
  },
  CUSTOM: {
    label: "Harga Custom",
    className:
      "bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/60",
  },
};

export default function ConfirmSetorModal({
  isOpen,
  onClose,
  onConfirm,
  data,
  loading,
}) {
  if (!isOpen) return null;

  const formatRupiah = (num) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(Number(num) || 0);

  const items = Array.isArray(data?.items) ? data.items : [];
  const isTunai = data?.metode_bayar === "JUAL_LANGSUNG";
  const totalBerat = items.reduce(
    (sum, item) => sum + Number(item?.berat || 0),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
        onClick={loading ? undefined : onClose}
      />

      <div className="relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden">
        {/* Header Modal */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight">
                Konfirmasi Transaksi Setoran
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Periksa kembali jenis sampah, tipe harga, dan total berat sebelum menyimpan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Tutup modal konfirmasi"
            className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Modal */}
        <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto">
          {/* Info Nasabah & Metode Pembayaran */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Nasabah Penyetor
                </p>
                <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate mt-0.5">
                  {data?.nasabah_name || "-"}
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-3 p-3.5 rounded-xl border ${
                isTunai
                  ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60"
                  : "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-800/60"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                  isTunai
                    ? "bg-white dark:bg-slate-900 border-amber-200/80 dark:border-amber-800/60 text-amber-600 dark:text-amber-400"
                    : "bg-white dark:bg-slate-900 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {isTunai ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <Wallet className="w-4 h-4" />
                )}
              </div>
              <div>
                <p
                  className={`text-[11px] font-medium ${
                    isTunai
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  Metode Pembayaran
                </p>
                <p
                  className={`text-[13px] font-bold mt-0.5 ${
                    isTunai
                      ? "text-amber-900 dark:text-amber-200"
                      : "text-emerald-900 dark:text-emerald-200"
                  }`}
                >
                  {isTunai ? "Jual Langsung (Tunai)" : "Tabung (Masuk Saldo)"}
                </p>
              </div>
            </div>
          </div>

          {/* Peringatan Pembayaran Tunai */}
          {isTunai && (
            <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 rounded-xl flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-semibold text-rose-800 dark:text-rose-300">
                  Perhatian: Transaksi Tunai Langsung
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-400 leading-relaxed mt-0.5">
                  Saldo tabungan nasabah di aplikasi{" "}
                  <span className="font-semibold">tidak akan bertambah</span>.
                  Pastikan uang tunai diserahkan langsung kepada nasabah.
                </p>
              </div>
            </div>
          )}

          {/* Tabel Rincian Item */}
          <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Item & Acuan Harga
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Berat & Satuan
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item, idx) => {
                  const priceBadge =
                    PRICE_TYPE_BADGE[item.tipe_harga] || PRICE_TYPE_BADGE.SISTEM;
                  const isOcean = item.tipe_setoran === "OCEAN_DEBRIS";

                  return (
                    <tr
                      key={`${item.barang_id}-${idx}`}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 block">
                          {item.nama_barang}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                              isOcean
                                ? "bg-sky-50/80 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60"
                                : "bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60"
                            }`}
                          >
                            {isOcean ? "Ocean" : "Community"}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${priceBadge.className}`}
                          >
                            <Tag size={9} />
                            {priceBadge.label}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="text-[12px] font-semibold text-slate-800 dark:text-slate-200 block">
                          {Number(item.berat || 0).toLocaleString("id-ID", {
                            maximumFractionDigits: 2,
                          })}{" "}
                          kg
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          @ {formatRupiah(item.harga_deal)}/kg
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right text-[12px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatRupiah(item.total_rp)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Catatan Petugas */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Catatan Transaksi
              </label>
            </div>
            <div className="px-3.5 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-800 text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {data?.catatan_petugas || "Tidak ada catatan tambahan."}
            </div>
          </div>

          {/* Grand Total */}
          <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-4 rounded-xl flex justify-between items-center">
            <div>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Total Diterima Nasabah ({items.length} item &middot;{" "}
                <span className="tabular-nums">
                  {totalBerat.toLocaleString("id-ID", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  kg
                </span>
                )
              </p>
              <p className="text-[22px] font-bold text-emerald-700 dark:text-emerald-300 tracking-tight tabular-nums mt-0.5">
                {formatRupiah(data?.total_rp)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Footer Action Buttons */}
        <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 disabled:opacity-50 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading || items.length === 0}
            className="flex-1 py-2.5 px-4 rounded-xl text-[13px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Konfirmasi Setoran</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}