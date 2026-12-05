"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText, Loader2 } from "lucide-react";

export default function ExportButtons({ exportRef }) {
  const [exportingType, setExportingType] = useState(null); // "excel" | "pdf" | null

  const handleExport = async (type) => {
    if (exportingType || !exportRef.current) return;
    setExportingType(type);
    try {
      if (type === "excel") {
        await exportRef.current.generateExcel();
      } else {
        await exportRef.current.generatePDF();
      }
    } finally {
      setExportingType(null);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        disabled={Boolean(exportingType)}
        onClick={() => handleExport("excel")}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-emerald-50/70 hover:text-emerald-700 hover:border-emerald-200/80 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400 disabled:opacity-50 transition-colors shadow-2xs"
        title="Unduh laporan format Excel (.xlsx)"
      >
        {exportingType === "excel" ? (
          <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin shrink-0" />
        ) : (
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        )}
        <span>Excel</span>
      </button>

      <button
        type="button"
        disabled={Boolean(exportingType)}
        onClick={() => handleExport("pdf")}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-red-50/70 hover:text-red-700 hover:border-red-200/80 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-50 transition-colors shadow-2xs"
        title="Unduh laporan format PDF (.pdf)"
      >
        {exportingType === "pdf" ? (
          <Loader2 className="w-3.5 h-3.5 text-red-600 animate-spin shrink-0" />
        ) : (
          <FileText className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
        )}
        <span>PDF</span>
      </button>
    </div>
  );
}