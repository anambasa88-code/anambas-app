"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function AdjustmentPagination({
  page,
  totalPages,
  isFetching,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  isFetching: boolean;
  onPageChange: (nextPage: number) => void;
}) {
  const WINDOW_STEP = 5;
  const windowIndex = Math.max(0, Math.floor((page - 1) / WINDOW_STEP));
  const startPage = windowIndex * WINDOW_STEP + 1;
  const endPage = Math.min(totalPages, startPage + WINDOW_STEP);

  const pages: number[] = [];
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  return (
    <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
        Halaman{" "}
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {page}
        </span>{" "}
        dari{" "}
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {totalPages.toLocaleString("id-ID")}
        </span>
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(page - 1, 1))}
          disabled={page <= 1 || isFetching}
          aria-label="Halaman sebelumnya"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1">
          {pages.map((item) => {
            const isActive = item === page;
            return (
              <button
                key={item}
                type="button"
                disabled={isFetching}
                onClick={() => onPageChange(item)}
                className={`min-w-[26px] h-6 px-1.5 rounded-md text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                  isActive
                    ? "bg-emerald-600 text-white border border-emerald-600 shadow-2xs"
                    : "bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(page + 1, totalPages))}
          disabled={page >= totalPages || isFetching}
          aria-label="Halaman berikutnya"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
