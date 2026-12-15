"use client";

import { useState, useEffect, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
  MutationCache,
  dehydrate,
  hydrate,
} from "@tanstack/react-query";
import { useNetwork } from "@/context/NetworkContext";
import { OFFLINE_SYNC_COMPLETED_EVENT } from "@/lib/syncManager";

interface HttpError {
  status?: number;
}

const CACHE_KEY = "bs_rq_cache_v1";

export default function QueryProvider({ children }: { children: ReactNode }) {
  const { reportNetworkSuccess, reportNetworkFailure } = useNetwork();

  const [queryClient] = useState(() => {
    const client = new QueryClient({
      queryCache: new QueryCache({
        onSuccess: () => reportNetworkSuccess(),
        onError: (error: Error) => {
          if (!(error as HttpError)?.status) reportNetworkFailure();
        },
      }),
      mutationCache: new MutationCache({
        onSuccess: () => reportNetworkSuccess(),
        onError: (error: Error) => {
          if (!(error as HttpError)?.status) reportNetworkFailure();
        },
      }),
      defaultOptions: {
        queries: {
          networkMode: "offlineFirst",
          staleTime: 45 * 1000,
          gcTime: 1000 * 60 * 60 * 24, // 24 jam agar tidak terhapus saat offline
          refetchOnWindowFocus: false,
          retry: 1,
        },
        mutations: {
          networkMode: "offlineFirst",
          retry: 0,
        },
      },
    });

    // Restore cache dari localStorage saat awal load
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) hydrate(client, JSON.parse(raw));
      } catch {}
    }

    return client;
  });

  useEffect(() => {
    // Simpan snapshot cache setiap ada perubahan query sukses
    const unsubscribe = queryClient.getQueryCache().subscribe(() => {
      try {
        const state = dehydrate(queryClient, {
          shouldDehydrateQuery: (q) => q.state.status === "success",
        });
        localStorage.setItem(CACHE_KEY, JSON.stringify(state));
      } catch {}
    });

    const handleSyncCompleted = () => {
      void queryClient.invalidateQueries();
    };

    window.addEventListener(OFFLINE_SYNC_COMPLETED_EVENT, handleSyncCompleted);
    return () => {
      unsubscribe();
      window.removeEventListener(
        OFFLINE_SYNC_COMPLETED_EVENT,
        handleSyncCompleted
      );
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
