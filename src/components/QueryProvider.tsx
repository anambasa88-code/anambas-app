"use client";

import { useState, useEffect, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
  MutationCache,
} from "@tanstack/react-query";
import { useNetwork } from "@/context/NetworkContext";
import { OFFLINE_SYNC_COMPLETED_EVENT } from "@/lib/syncManager";

interface HttpError {
  status?: number;
}

export default function QueryProvider({ children }: { children: ReactNode }) {
  const { reportNetworkSuccess, reportNetworkFailure } = useNetwork();

  const [queryClient] = useState(
    () =>
      new QueryClient({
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
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
          mutations: {
            networkMode: "offlineFirst",
            retry: 0,
          },
        },
      })
  );

  useEffect(() => {
    const handleSyncCompleted = () => {
      void queryClient.invalidateQueries();
    };

    window.addEventListener(OFFLINE_SYNC_COMPLETED_EVENT, handleSyncCompleted);
    return () => {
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
