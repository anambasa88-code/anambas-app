"use client";

import { Filter, RotateCcw } from "lucide-react";

export default function FilterControls({
  filters,
  setFilters,
  handleFilter,
}) {
  const handleReset = () => {
    setFilters({
      mode: "DATE",
      startDate: "",
      endDate: "",
      startMonth: "",
      endMonth: "",
    });
  };

  const hasActiveFilter =
    filters.startDate ||
    filters.endDate ||
    filters.startMonth ||
    filters.endMonth;

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Mode Switcher (Segmented Control SaaS) */}
      <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 rounded-lg w-fit shrink-0">
        <button
          type="button"
          onClick={() => setFilters({ ...filters, mode: "DATE" })}
          className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-md transition-all ${
            filters.mode === "DATE"
              ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          }`}
        >
          Rentang Tanggal
        </button>
        <button
          type="button"
          onClick={() => setFilters({ ...filters, mode: "MONTH" })}
          className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-md transition-all ${
            filters.mode === "MONTH"
              ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          }`}
        >
          Pilih Bulan
        </button>
      </div>

      {/* Inputs & Action */}
      <div className="flex flex-wrap items-center gap-2.5">
        {filters.mode === "DATE" ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Dari
              </span>
              <input
                type="date"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-[12px] text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                value={filters.startDate}
                onChange={(e) =>
                  setFilters({ ...filters, startDate: e.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                s/d
              </span>
              <input
                type="date"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-[12px] text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                value={filters.endDate}
                onChange={(e) =>
                  setFilters({ ...filters, endDate: e.target.value })
                }
              />
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Dari
              </span>
              <input
                type="month"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-[12px] text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                value={filters.startMonth}
                onChange={(e) =>
                  setFilters({ ...filters, startMonth: e.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                s/d
              </span>
              <input
                type="month"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-[12px] text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                value={filters.endMonth}
                onChange={(e) =>
                  setFilters({ ...filters, endMonth: e.target.value })
                }
              />
            </div>
          </>
        )}

        <div className="flex items-center gap-1.5">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleReset}
              title="Reset filter"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[12px] font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={handleFilter}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[12px] font-medium transition-colors shadow-2xs"
          >
            <Filter className="w-3.5 h-3.5" />
            Terapkan
          </button>
        </div>
      </div>
    </div>
  );
}