"use client";

import { CalendarRange, Filter, RotateCcw, Search, X } from "lucide-react";

const TIPE_OPTIONS = [
  { value: "ALL", label: "Semua" },
  { value: "SETOR", label: "Setor" },
  { value: "TARIK", label: "Tarik" },
];

export default function TransaksiFilterPanel({
  draftFilters = { search: "", tipe: "ALL", startDate: "", endDate: "" },
  appliedFilters = { search: "", tipe: "ALL", startDate: "", endDate: "" },
  onDraftChange,
  onApply,
  onReset,
  isFetching = false,
}) {
  const hasUnappliedChanges =
    (draftFilters.search || "") !== (appliedFilters.search || "") ||
    (draftFilters.tipe || "ALL") !== (appliedFilters.tipe || "ALL") ||
    (draftFilters.startDate || "") !== (appliedFilters.startDate || "") ||
    (draftFilters.endDate || "") !== (appliedFilters.endDate || "");

  const hasAnyFilter =
    Boolean(draftFilters.search) ||
    draftFilters.tipe !== "ALL" ||
    Boolean(draftFilters.startDate) ||
    Boolean(draftFilters.endDate) ||
    Boolean(appliedFilters.search) ||
    appliedFilters.tipe !== "ALL" ||
    Boolean(appliedFilters.startDate) ||
    Boolean(appliedFilters.endDate);

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 shadow-2xs"
    >
      <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
        {/* 1. Pencarian Nasabah / ID */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari nasabah atau ID transaksi"
            value={draftFilters.search || ""}
            onChange={(e) => onDraftChange?.("search", e.target.value)}
            placeholder="Cari nasabah, nickname, atau ID transaksi..."
            className="w-full h-9 pl-8 pr-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 focus:bg-white dark:focus:bg-slate-900 text-[12px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-slate-100/10 focus:border-slate-400 dark:focus:border-slate-600 transition"
          />
          {draftFilters.search && (
            <button
              type="button"
              onClick={() => onDraftChange?.("search", "")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 2. Segmented Control Tipe */}
        <div className="inline-flex h-9 p-0.5 rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shrink-0">
          {TIPE_OPTIONS.map(({ value, label }) => {
            const active = (draftFilters.tipe || "ALL") === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onDraftChange?.("tipe", value)}
                className={`px-3 rounded-md text-[12px] font-medium transition-all ${
                  active
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* 3. Rentang Tanggal Terpadu */}
        <div className="flex items-center h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 px-2.5 gap-2 shrink-0">
          <CalendarRange className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="date"
            aria-label="Tanggal mulai"
            value={draftFilters.startDate || ""}
            onChange={(e) => onDraftChange?.("startDate", e.target.value)}
            className="bg-transparent text-[12px] text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none cursor-pointer w-[112px]"
          />
          <span className="text-[11px] text-slate-300 dark:text-slate-600 select-none">
            s/d
          </span>
          <input
            type="date"
            aria-label="Tanggal akhir"
            value={draftFilters.endDate || ""}
            min={draftFilters.startDate || undefined}
            onChange={(e) => onDraftChange?.("endDate", e.target.value)}
            className="bg-transparent text-[12px] text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none cursor-pointer w-[112px]"
          />
        </div>

        {/* 4. Tombol Terapkan & Reset */}
        <div className="flex items-center gap-2 shrink-0 ml-auto xl:ml-0">
          {hasAnyFilter && (
            <button
              type="button"
              onClick={onReset}
              disabled={isFetching}
              title="Reset filter"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[12px] font-medium text-slate-600 dark:text-slate-300 transition disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="submit"
            disabled={isFetching}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border text-[12px] font-medium transition shadow-2xs disabled:opacity-50 ${
              hasUnappliedChanges
                ? "border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white"
                : "border-slate-900 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
            {hasUnappliedChanges && (
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-amber-300"
              />
            )}
          </button>
        </div>
      </div>
    </form>
  );
}