"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useNetwork } from "@/context/NetworkContext";
import { syncPendingTransactions } from "@/lib/syncManager";

export default function SyncInit() {
  const { canMutateOnline } = useNetwork();

  useEffect(() => {
    if (!canMutateOnline) return;

    let cancelled = false;

    const runSync = async () => {
      const { syncedCount } = await syncPendingTransactions();
      if (!cancelled && syncedCount > 0) {
        toast.success(
          `${syncedCount} transaksi lokal berhasil disinkronkan ke server.`
        );
      }
    };

    void runSync();

    return () => {
      cancelled = true;
    };
  }, [canMutateOnline]);

  return null;
}
