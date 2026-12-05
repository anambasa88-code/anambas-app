"use client";

import { Trash2 } from "lucide-react";

const formatRp = (num) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

export default function CartItemRow({ item, onRemove }) {
  if (!item) return null;

  const isCommunity = item.tipe_setoran === "COMMUNITY";

  return (
    <div className="group flex items-center justify-between gap-3 py-3 px-1 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg">
      {/* Info Item */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 truncate">
            {item.nama_barang}
          </p>
          <span
            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border shrink-0 ${
              isCommunity
                ? "bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60"
                : "bg-sky-50/80 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60"
            }`}
          >
            {isCommunity ? "Community" : "Ocean"}
          </span>
        </div>

        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
          {Number(item.berat || 0).toLocaleString("id-ID", {
            maximumFractionDigits: 2,
          })}{" "}
          kg &times; {formatRp(item.harga_deal)}
        </p>
      </div>

      {/* Subtotal + Tombol Hapus */}
      <div className="flex items-center gap-2 shrink-0">
        <p className="text-[12px] font-bold text-slate-900 dark:text-white tabular-nums">
          {formatRp(item.total_rp)}
        </p>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Hapus ${item.nama_barang} dari keranjang`}
          className="p-1.5 rounded-lg border border-transparent text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-200/70 dark:hover:border-rose-800/60 transition-colors"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}