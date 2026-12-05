"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const KATEGORI_LIST = [
  { key: "PLASTIK", label: "Plastik", color: "#0ea5e9" },
  { key: "KERTAS", label: "Kertas", color: "#10b981" },
  { key: "LOGAM", label: "Logam", color: "#475569" },
  { key: "CAMPURAN", label: "Campuran", color: "#6366f1" },
  { key: "LAINNYA", label: "Lainnya", color: "#94a3b8" },
];

export default function RiwayatSummaryGrid({
  summary = {},
  formatRupiah,
  formatKg,
}) {
  const [showKategoriDetail, setShowKategoriDetail] = useState(false);

  const totalSetor = Number(summary.totalSetor) || 0;
  const totalTarik = Number(summary.totalTarik) || 0;
  const saldoAktif = Number(summary.saldoAktif) || 0;
  const totalBeratSampah = Number(summary.totalBeratSampah) || 0;
  const beratPerKategori =
    summary.beratPerKategori && typeof summary.beratPerKategori === "object"
      ? summary.beratPerKategori
      : {};

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Saldo Aktif */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Saldo Aktif
            </p>
            <p className="mt-1 text-lg font-bold text-sky-600 dark:text-sky-400 tabular-nums tracking-tight">
              {formatRupiah(saldoAktif)}
            </p>
          </div>
          <span className="w-8 h-8 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-50/80 dark:bg-sky-950/40 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
            <Wallet className="w-4 h-4" />
          </span>
        </div>

        {/* Total Setor (Clickable untuk rincian berat) */}
        <button
          type="button"
          onClick={() => setShowKategoriDetail((prev) => !prev)}
          className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800 shadow-2xs flex items-center justify-between text-left transition-colors"
        >
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Setor
              </p>
              <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                {showKategoriDetail ? "Tutup" : "Rincian"}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
                {totalSetor.toLocaleString("id-ID")}x
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                ({formatKg(totalBeratSampah)})
              </span>
            </div>
          </div>
          <span className="w-8 h-8 rounded-lg border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            {showKategoriDetail ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {/* Total Penarikan */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Total Penarikan
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {totalTarik.toLocaleString("id-ID")}x transaksi
            </p>
          </div>
          <span className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
            <ArrowDownRight className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Panel Rincian Berat per Kategori (Muncul saat kartu Total Setor diklik) */}
      {showKategoriDetail && (
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Rincian Berat Terkumpul per Kategori
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Total: {formatKg(totalBeratSampah)}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {KATEGORI_LIST.map((kat) => {
              const berat = Number(beratPerKategori[kat.key]) || 0;
              return (
                <div
                  key={kat.key}
                  className="px-3 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: kat.color }}
                    />
                    <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {kat.label}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {formatKg(berat)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}