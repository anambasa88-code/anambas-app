"use client";

import { useEffect, useState } from "react";
import { CalendarRange, RotateCcw, Search, X } from "lucide-react";
import type { TransaksiFilterState } from "@/types/transaksi";

const TIPE_OPTIONS: Array<{ value: TransaksiFilterState["tipe"]; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "SETOR", label: "Setor" },
  { value: "TARIK", label: "Tarik" },
];

export default function TransaksiFilterPanel({
  filters,
  onChangeFilter,
  onReset,
  isFetching = false,
}: {
  filters: TransaksiFilterState;
  onChangeFilter: <K extends keyof TransaksiFilterState>(
    key: K,
    value: TransaksiFilterState[K],
  ) => void;
  onReset: () => void;
  isFetching?: boolean;
}) {
  const [searchInput, setSearchInput] = useState<string>(filters.search || "");

  useEffect(() => {
    setSearchInput(filters.search || "");
  }, [filters.search]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === (filters.search || "")) return;

    const timer = setTimeout(() => {
      onChangeFilter("search", trimmed);
    }, 450);

    return () => clearTimeout(timer);
  }, [searchInput, filters.search, onChangeFilter]);

  const activeChips: Array<{ label: string; onClear: () => void }> = [];

  if (filters.search) {
    activeChips.push({
      label: `Cari: "${filters.search}"`,
      onClear: () => {
        setSearchInput("");
        onChangeFilter("search", "");
      },
    });
  }

  if (filters.tipe && filters.tipe !== "ALL") {
    activeChips.push({
      label: `Tipe: ${filters.tipe === "SETOR" ? "Setor" : "Tarik"}`,
      onClear: () => onChangeFilter("tipe", "ALL"),
    });
  }

  if (filters.startDate || filters.endDate) {
    const rangeLabel =
      filters.startDate && filters.endDate
        ? `${filters.startDate} s/d ${filters.endDate}`
        : filters.startDate
          ? `Mulai ${filters.startDate}`
          : `Sampai ${filters.endDate}`;

    activeChips.push({
      label: `Tanggal: ${rangeLabel}`,
      onClear: () => {
        onChangeFilter("startDate", "");
        onChangeFilter("endDate", "");
      },
    });
  }

  const hasAnyFilter = activeChips.length > 0 || Boolean(filters.nasabahId);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 shadow-2xs space-y-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari nasabah atau ID transaksi"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nasabah, nickname, atau ID transaksi..."
            className="w-full h-9 pl-8 pr-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 focus:bg-white dark:focus:bg-slate-900 text-[12px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                onChangeFilter("search", "");
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="inline-flex h-9 p-0.5 rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shrink-0">
          {TIPE_OPTIONS.map(({ value, label }) => {
            const active = (filters.tipe || "ALL") === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChangeFilter("tipe", value)}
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

        <div className="flex items-center h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 px-2.5 gap-2 shrink-0">
          <CalendarRange className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="date"
            aria-label="Tanggal mulai"
            value={filters.startDate || ""}
            onChange={(e) => onChangeFilter("startDate", e.target.value)}
            className="bg-transparent text-[12px] text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none cursor-pointer w-[112px]"
          />
          <span className="text-[11px] text-slate-300 dark:text-slate-600 select-none">
            s/d
          </span>
          <input
            type="date"
            aria-label="Tanggal akhir"
            value={filters.endDate || ""}
            min={filters.startDate || undefined}
            onChange={(e) => onChangeFilter("endDate", e.target.value)}
            className="bg-transparent text-[12px] text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none cursor-pointer w-[112px]"
          />
        </div>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              onReset();
            }}
            disabled={isFetching}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[12px] font-medium text-slate-600 dark:text-slate-300 transition disabled:opacity-40 shrink-0 ml-auto xl:ml-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {activeChips.length > 0 && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center flex-wrap gap-1.5">
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mr-1">
            Filter aktif:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/50 transition-colors"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
