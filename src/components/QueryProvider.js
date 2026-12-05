"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export default function QueryProvider({ children }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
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