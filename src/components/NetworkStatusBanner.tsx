"use client";

import { useState, useEffect, useCallback } from "react";
import { WifiOff, AlertTriangle, CheckCircle2, RefreshCw, AlertCircle } from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import { getPendingTransactions } from "@/lib/offlineQueue";
import { OFFLINE_QUEUE_EVENT } from "@/lib/syncManager";

export function NetworkStatusBanner() {
  const { status, justRecovered, recheckNow } = useNetwork();
  const [pendingCount, setPendingCount] = useState(0);

  const refreshQueueCount = useCallback(async () => {
    try {
      const items = await getPendingTransactions();
      setPendingCount(Array.isArray(items) ? items.length : 0);
    } catch {
      setPendingCount(0);
    }
  }, []);

  useEffect(() => {
    void refreshQueueCount();
    window.addEventListener(OFFLINE_QUEUE_EVENT, refreshQueueCount);
    return () => window.removeEventListener(OFFLINE_QUEUE_EVENT, refreshQueueCount);
  }, [refreshQueueCount, status, justRecovered]);

  if (status === "online-healthy" && !justRecovered && pendingCount === 0) {
    return null;
  }

  if (status === "online-healthy" && (justRecovered || pendingCount > 0)) {
    return (
      <div
        role="status"
        className="sticky top-0 z-50 w-full bg-emerald-50 dark:bg-emerald-950/90 backdrop-blur-md border-b border-emerald-200 dark:border-emerald-800 px-4 py-2 text-[12px] text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-2"
      >
        {pendingCount > 0 ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 animate-spin shrink-0" />
            <span className="font-medium">Koneksi kembali online. Menyinkronkan data...</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[11px] font-semibold tabular-nums">
              {pendingCount} Antrean
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium">Koneksi internet kembali normal.</span>
          </>
        )}
      </div>
    );
  }

  if (status === "degraded") {
    return (
      <div
        role="status"
        className="sticky top-0 z-50 w-full bg-amber-50 dark:bg-amber-950/90 backdrop-blur-md border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-[12px] text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            <strong className="font-semibold">Sinyal internet tidak stabil.</strong>{" "}
            Pengiriman data mungkin lambat, tunggu proses selesai sebelum klik ulang.
          </span>
          {pendingCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/70 dark:bg-amber-900 text-[11px] font-semibold tabular-nums">
              <AlertCircle className="w-3 h-3" />
              {pendingCount} Antrean
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void recheckNow()}
          className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white/80 dark:bg-slate-900 text-[11px] font-medium hover:bg-amber-100/60 transition flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
          Cek Sinyal
        </button>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 w-full bg-rose-50 dark:bg-rose-950/90 backdrop-blur-md border-b border-rose-200 dark:border-rose-800 px-4 py-2 text-[12px] text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2 flex-wrap">
        <WifiOff className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
        <span>
          <strong className="font-semibold">Tidak ada koneksi internet.</strong>{" "}
          Periksa kuota data atau jaringan Wi-Fi Anda.
        </span>
        {pendingCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-200/70 dark:bg-rose-900 text-[11px] font-semibold tabular-nums">
            <AlertCircle className="w-3 h-3" />
            {pendingCount} Antrean
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => void recheckNow()}
        className="px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-700 bg-white/80 dark:bg-slate-900 text-[11px] font-medium hover:bg-rose-100/60 transition flex items-center gap-1.5 shrink-0"
      >
        <RefreshCw className="w-3 h-3" />
        Coba Lagi
      </button>
    </div>
  );
}
