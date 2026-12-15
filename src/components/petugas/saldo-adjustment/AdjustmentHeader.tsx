"use client";

import { Scale, RefreshCw, WifiOff } from "lucide-react";

export function AdjustmentHeader({
  isOffline,
  isFetching,
  onRefresh,
}: {
  isOffline: boolean;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs">
      <div className="flex items-start sm:items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
          <Scale className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Riwayat Koreksi Saldo
            </h1>
            {isOffline && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60">
                <WifiOff size={11} />
                Offline
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Catatan audit penyesuaian saldo tabungan nasabah di unit Anda.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isFetching || isOffline}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
      >
        <RefreshCw
          size={13}
          className={isFetching ? "animate-spin text-emerald-600" : ""}
        />
        <span>Refresh</span>
      </button>
    </div>
  );
}
