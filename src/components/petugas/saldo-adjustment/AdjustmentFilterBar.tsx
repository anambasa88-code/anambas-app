"use client";

import { Search, X } from "lucide-react";

export function AdjustmentFilterBar({
  searchInput,
  onSearchChange,
  onClearSearch,
  totalData,
}: {
  searchInput: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  totalData: number;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-xl shadow-2xs">
      <div className="relative w-full sm:w-80">
        <Search
          size={14}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
        />
        <input
          type="text"
          placeholder="Cari nama nasabah atau username..."
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-8 py-2 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-lg text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
        />
        {searchInput && (
          <button
            type="button"
            onClick={onClearSearch}
            aria-label="Hapus pencarian"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
        <span>Total Catatan:</span>
        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200">
          {totalData.toLocaleString("id-ID")} catatan
        </span>
      </div>
    </div>
  );
}
