"use client";

import { LayoutGrid, Recycle, FileText, Wrench, Package, Layers, } from "lucide-react";

const CATEGORY_CONFIG = [
  {
    id: "SEMUA",
    label: "Semua",
    icon: LayoutGrid,
    dotColor: "bg-emerald-500",
    activeText: "text-slate-900 dark:text-white",
  },
  {
    id: "PLASTIK",
    label: "Plastik",
    icon: Recycle,
    dotColor: "bg-sky-500",
    activeText: "text-sky-700 dark:text-sky-400",
  },
  {
    id: "KERTAS",
    label: "Kertas",
    icon: FileText,
    dotColor: "bg-emerald-500",
    activeText: "text-emerald-700 dark:text-emerald-400",
  },
  {
    id: "LOGAM",
    label: "Logam",
    icon: Wrench,
    dotColor: "bg-slate-600 dark:bg-slate-400",
    activeText: "text-slate-800 dark:text-slate-200",
  },
  {
    id: "CAMPURAN",
    label: "Campuran",
    icon: Package,
    dotColor: "bg-indigo-500",
    activeText: "text-indigo-700 dark:text-indigo-400",
  },
  {
    id: "LAINNYA",
    label: "Lainnya",
    icon: Layers,
    dotColor: "bg-slate-400",
    activeText: "text-slate-700 dark:text-slate-300",
  },
];

export default function CategoryTabs({
  activeCategory,
  onCategoryChange,
  counts = {},
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter kategori sampah"
      className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-1 rounded-xl"
    >
      {CATEGORY_CONFIG.map((cat) => {
        const Icon = cat.icon;
        const isActive = activeCategory === cat.id;
        const count = counts?.[cat.id];

        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onCategoryChange(cat.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-all duration-150 whitespace-nowrap ${
              isActive
                ? `bg-white dark:bg-slate-800 ${cat.activeText} font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80`
                : "border border-transparent text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800/50"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isActive ? cat.dotColor : "bg-slate-300 dark:bg-slate-600"
              }`}
            />
            <Icon size={13} className="shrink-0 opacity-85" />
            <span>{cat.label}</span>
            {typeof count === "number" && (
              <span
                className={`ml-0.5 text-[10px] tabular-nums px-1.5 py-0.2 rounded-md ${
                  isActive
                    ? "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                    : "text-slate-400 dark:text-slate-500"
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}