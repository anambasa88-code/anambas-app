"use client";

import { ChevronRight, Check, Scale } from "lucide-react";

const CATEGORY_STYLES = {
  PLASTIK: {
    dot: "bg-sky-500",
    badge:
      "bg-sky-50/80 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400 border-sky-200/70 dark:border-sky-800/60",
  },
  KERTAS: {
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60",
  },
  LOGAM: {
    dot: "bg-slate-600 dark:bg-slate-400",
    badge:
      "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700",
  },
  CAMPURAN: {
    dot: "bg-indigo-500",
    badge:
      "bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/60",
  },
  LAINNYA: {
    dot: "bg-slate-400",
    badge:
      "bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 border-slate-200/70 dark:border-slate-700/70",
  },
};

const formatRp = (num) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

export default function BarangRow({
  barang,
  isSelected,
  onClick,
  cartWeight = 0,
}) {
  if (!barang) return null;

  const style =
    CATEGORY_STYLES[barang.kategori_utama] || CATEGORY_STYLES.LAINNYA;
  const hasInCart = Number(cartWeight) > 0;

  return (
    <button
      type="button"
      onClick={() => onClick(barang)}
      className={`w-full text-left flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors duration-150 border-l-2 ${
        isSelected
          ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-l-emerald-600 dark:border-l-emerald-500"
          : "border-l-transparent hover:bg-slate-50/90 dark:hover:bg-slate-800/50 hover:border-l-slate-300 dark:hover:border-l-slate-700"
      }`}
    >
      {/* Titik Indikator Kategori */}
      <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />

      {/* Nama Barang & Badge Kategori */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p
            className={`text-[13px] font-semibold truncate ${
              isSelected
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-slate-900 dark:text-slate-100"
            }`}
          >
            {barang.nama_barang}
          </p>
          {hasInCart && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums bg-emerald-100/80 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 shrink-0">
              <Scale size={10} />
              {Number(cartWeight).toLocaleString("id-ID", {
                maximumFractionDigits: 2,
              })}{" "}
              kg
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 mt-1">
          <span
            className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium border ${style.badge}`}
          >
            {barang.kategori_utama}
          </span>
        </div>
      </div>

      {/* Harga Sistem & Harga Lokal */}
      <div className="text-right shrink-0 space-y-0.5 tabular-nums">
        <p className="text-[13px] font-bold text-slate-900 dark:text-white">
          {formatRp(barang.harga_pusat ?? barang.harga_aktif)}
          <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500 ml-0.5">
            /kg
          </span>
        </p>
        {barang.harga_lokal && (
          <p className="text-[10px] font-medium text-sky-600 dark:text-sky-400">
            Lokal: {formatRp(barang.harga_lokal)}
          </p>
        )}
      </div>

      {/* Indikator Kanan */}
      <div className="shrink-0 ml-1">
        {isSelected ? (
          <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center">
            <Check size={11} className="text-white" strokeWidth={2.5} />
          </div>
        ) : (
          <ChevronRight
            size={15}
            className="text-slate-400 dark:text-slate-500"
          />
        )}
      </div>
    </button>
  );
}
