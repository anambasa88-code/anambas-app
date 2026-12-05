"use client";

import { User, MapPin, Hash } from "lucide-react";

export default function NasabahProfileHeader({ nasabah, isLoading }) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs flex items-center gap-3.5 animate-pulse">
        <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-44 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-64 bg-slate-100 dark:bg-slate-800/70 rounded" />
        </div>
      </div>
    );
  }

  if (!nasabah) return null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 flex items-center justify-center shrink-0">
          <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-slate-900 dark:text-white truncate">
            {nasabah.nama_lengkap}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Hash className="w-3 h-3 text-slate-400" />
              {nasabah.nik || "-"}
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">
              |
            </span>
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">
                {nasabah.desa || "-"} - {nasabah.alamat || "-"}
              </span>
            </span>
          </div>
        </div>
      </div>

      {nasabah.no_hp && (
        <div className="shrink-0">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 tabular-nums">
            Telp: {nasabah.no_hp}
          </span>
        </div>
      )}
    </div>
  );
}