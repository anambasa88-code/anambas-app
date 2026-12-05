"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  RotateCcw,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
} from "lucide-react";

export default function DashboardError({ error, reset }) {
  const router = useRouter();
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error("[Dashboard Error Boundary]:", error);
  }, [error]);

  const errorMessage =
    error?.message || "Terjadi kendala saat memproses tampilan halaman ini.";

  const handleCopyError = async () => {
    try {
      const logText = [
        `Message: ${errorMessage}`,
        error?.digest ? `Digest: ${error.digest}` : null,
        error?.stack ? `Stack:\n${error.stack}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      await navigator.clipboard.writeText(logText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abaikan jika clipboard tidak tersedia
    }
  };

  return (
    <div className="p-5 md:p-6 w-full min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 md:p-6 shadow-2xs space-y-5">
        {/* Header Status */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <AlertTriangle size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
                Halaman Mengalami Kendala
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/60">
                Runtime Error
              </span>
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Sistem mendeteksi ketidaksesuaian data saat merender halaman ini.
              Data Anda tetap aman dan Anda dapat memuat ulang komponen atau
              kembali ke halaman sebelumnya.
            </p>
          </div>
        </div>

        {/* Ringkasan Pesan Error */}
        <div className="p-3.5 rounded-lg bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3">
          <p className="text-[12px] font-mono text-slate-700 dark:text-slate-300 break-words leading-relaxed">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={handleCopyError}
            title="Salin detail error"
            className="p-1.5 rounded-md border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors shrink-0"
          >
            {copied ? (
              <Check size={13} className="text-emerald-600" />
            ) : (
              <Copy size={13} />
            )}
          </button>
        </div>

        {/* Detail Teknis (Collapsible) */}
        {(error?.digest || error?.stack) && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              {showDetails ? (
                <ChevronUp size={13} />
              ) : (
                <ChevronDown size={13} />
              )}
              <span>
                {showDetails
                  ? "Sembunyikan detail teknis"
                  : "Lihat detail teknis"}
              </span>
            </button>

            {showDetails && (
              <div className="p-3 rounded-lg bg-slate-950 text-slate-300 border border-slate-800 overflow-x-auto max-h-44">
                {error?.digest && (
                  <p className="text-[11px] font-mono text-slate-400 mb-1.5 tabular-nums">
                    Digest ID: {error.digest}
                  </p>
                )}
                {error?.stack && (
                  <pre className="text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-words text-slate-300">
                    {error.stack}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tombol Aksi */}
        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-[12px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Kembali</span>
          </button>

          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-600/20 bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold transition-colors"
          >
            <RotateCcw size={14} />
            <span>Muat Ulang Halaman</span>
          </button>
        </div>
      </div>
    </div>
  );
}   