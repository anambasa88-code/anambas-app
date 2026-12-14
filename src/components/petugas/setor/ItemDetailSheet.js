"use client";

import { X, Plus, Scale, Tag } from "lucide-react";

const formatRp = (num) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

export default function ItemDetailSheet({
  barang,
  tempItem,
  onTempItemChange,
  onAddToCart,
  onClose,
}) {
  if (!barang) return null;

  const { tipe_harga, harga_manual, berat, tipe_setoran } = tempItem;

  const getHargaPreview = () => {
    if (tipe_harga === "SISTEM") {
      return Number(barang.harga_pusat ?? barang.harga_aktif) || 0;
    }
    if (tipe_harga === "LOKAL") {
      return barang.harga_lokal ? Number(barang.harga_lokal) : 0;
    }
    return Number(harga_manual) || 0;
  };

  const hargaSatuan = getHargaPreview();
  const beratNum = Number(berat) || 0;
  const previewTotal = hargaSatuan * beratNum;

  const PRICE_OPTIONS = [
    {
      key: "SISTEM",
      label: "Harga Sistem",
      value: formatRp(barang.harga_pusat ?? barang.harga_aktif),
      available: true,
    },
    {
      key: "LOKAL",
      label: "Harga Lokal",
      value: barang.harga_lokal ? formatRp(barang.harga_lokal) : "Belum diatur",
      available: Boolean(barang.harga_lokal),
    },
    {
      key: "CUSTOM",
      label: "Harga Custom",
      value: "Input manual",
      available: true,
    },
  ];

  const handleQuickWeight = (increment) => {
    const next = Math.max(0, Number((beratNum + increment).toFixed(2)));
    onTempItemChange({ berat: String(next) });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Sheet / Dialog */}
      <div className="relative z-10 w-full md:max-w-md bg-white dark:bg-slate-900 border-t md:border border-slate-200/80 dark:border-slate-800 rounded-t-2xl md:rounded-2xl shadow-xl overflow-hidden">
        {/* Handle khusus mobile */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <div className="w-9 h-1 bg-slate-200 dark:bg-slate-700 rounded-full" />
        </div>

        <div className="p-5 space-y-4 max-h-[88vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
            <div className="min-w-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60">
                {barang.kategori_utama || "SAMPAH"}
              </span>
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                {barang.nama_barang}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail barang"
              className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <X size={15} />
            </button>
          </div>

          {/* Pilihan Tipe Harga */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Tag size={12} className="text-slate-400" />
              Acuan Harga / kg
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRICE_OPTIONS.map(({ key, label, value, available }) => {
                const isSelected = tipe_harga === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!available}
                    onClick={() =>
                      onTempItemChange({ tipe_harga: key, harga_manual: "" })
                    }
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      !available
                        ? "opacity-45 cursor-not-allowed border-slate-200/70 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
                        : isSelected
                          ? "border-emerald-600 dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-2xs"
                          : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-medium block ${
                        isSelected
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {label}
                    </span>
                    <span
                      className={`text-[12px] font-bold tabular-nums block mt-0.5 truncate ${
                        isSelected
                          ? "text-emerald-800 dark:text-emerald-200"
                          : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {value}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Harga Manual jika Custom */}
          {tipe_harga === "CUSTOM" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Harga Custom (Rp/kg)
                </label>
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 rounded-md tabular-nums">
                  Batas: {formatRp(barang.batas_bawah)} -{" "}
                  {formatRp(barang.batas_atas)}
                </span>
              </div>
              <input
                type="number"
                min={Number(barang.batas_bawah || 0)}
                max={Number(barang.batas_atas || 99999999)}
                value={harga_manual}
                onChange={(e) =>
                  onTempItemChange({ harga_manual: e.target.value })
                }
                className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all placeholder:text-slate-400"
                placeholder="Masukkan nominal harga per kg..."
              />
            </div>
          )}

          {/* Input Berat & Sumber Setoran */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Scale size={12} className="text-slate-400" />
                Berat Timbangan (kg)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                value={berat}
                onChange={(e) => {
                  const value = e.target.value;
                  if (/^\d*\.?\d{0,2}$/.test(value)) {
                    onTempItemChange({ berat: value });
                  }
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all placeholder:text-slate-400"
                placeholder="0.00"
              />
              {/* Tombol cepat tambah berat */}
              <div className="flex items-center gap-1 pt-0.5">
                {[0.5, 1, 5].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onClick={() => handleQuickWeight(inc)}
                    className="flex-1 py-1 rounded-md text-[10px] font-medium tabular-nums border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    +{inc} kg
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Sumber Sampah
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  {
                    key: "COMMUNITY",
                    label: "Community",
                    activeClass:
                      "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-400",
                  },
                  {
                    key: "OCEAN_DEBRIS",
                    label: "Ocean",
                    activeClass:
                      "bg-sky-50/80 dark:bg-sky-950/40 border-sky-600 dark:border-sky-500 text-sky-700 dark:text-sky-400",
                  },
                ].map(({ key, label, activeClass }) => {
                  const isSelected = tipe_setoran === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onTempItemChange({ tipe_setoran: key })}
                      className={`h-[42px] px-2 rounded-xl text-[11px] font-semibold border transition-all ${
                        isSelected
                          ? activeClass
                          : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Preview Kalkulasi */}
          <div className="p-3.5 bg-slate-50/90 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Estimasi Subtotal
              </p>
              <p className="text-[18px] font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums mt-0.5">
                {formatRp(previewTotal)}
              </p>
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums text-right">
              {beratNum.toLocaleString("id-ID", { maximumFractionDigits: 2 })}{" "}
              kg &times; {formatRp(hargaSatuan)}
            </p>
          </div>

          {/* Tombol Tambah ke Keranjang */}
          <button
            type="button"
            onClick={onAddToCart}
            disabled={beratNum <= 0 || hargaSatuan <= 0}
            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl text-[13px] font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <Plus size={15} />
            <span>Tambah ke Keranjang</span>
          </button>
        </div>
      </div>
    </div>
  );
}
