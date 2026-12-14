"use client";

import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
  MutationCache,
} from "@tanstack/react-query";
import { useNetwork } from "@/context/NetworkContext";

export default function QueryProvider({ children }) {
  const { reportNetworkSuccess, reportNetworkFailure } = useNetwork();

  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onSuccess: () => reportNetworkSuccess(),
          onError: (error) => {
            // Hanya laporkan jika error jaringan (bukan error HTTP 400/401/403/404)
            if (!error?.status) reportNetworkFailure();
          },
        }),
        mutationCache: new MutationCache({
          onSuccess: () => reportNetworkSuccess(),
          onError: (error) => {
            if (!error?.status) reportNetworkFailure();
          },
        }),
        defaultOptions: {
          queries: {
            // Optimal untuk Vercel Serverless + Supabase:
            // Data dianggap segar 45 detik -> hemat invocation Vercel & koneksi DB Supabase
            staleTime: 45 * 1000,
            // Simpan cache di memori browser selama 5 menit
            gcTime: 5 * 60 * 1000,
            // Matikan auto-refetch saat pindah tab agar tidak membebani serverless function
            refetchOnWindowFocus: false,
            // Coba ulang maksimal 1x jika jaringan sempat putus
            retry: 1,
          },
          mutations: {
            // Mutasi (Setor/Tarik/Simpan) jangan pernah auto-retry agar tidak terjadi transaksi ganda
            retry: 0,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
