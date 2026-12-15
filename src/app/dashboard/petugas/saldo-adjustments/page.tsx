"use client";

import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNetwork } from "@/context/NetworkContext";
import { AdjustmentHeader } from "@/components/petugas/saldo-adjustment/AdjustmentHeader";
import { AdjustmentFilterBar } from "@/components/petugas/saldo-adjustment/AdjustmentFilterBar";
import { AdjustmentTable } from "@/components/petugas/saldo-adjustment/AdjustmentTable";
import { AdjustmentPagination } from "@/components/petugas/saldo-adjustment/AdjustmentPagination";
import type { SaldoAdjustmentItem } from "@/types/transaksi";

const LIMIT = 10;

export default function RiwayatKoreksiPage() {
  const { isOffline, reportNetworkSuccess, reportNetworkFailure } =
    useNetwork();

  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Debounce 450ms agar server tidak ditembak setiap ketikan huruf
  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      setAppliedSearch((prev) => {
        if (prev !== trimmed) setPage(1);
        return trimmed;
      });
    }, 450);

    return () => clearTimeout(handler);
  }, [searchInput]);

  // TanStack Query offlineFirst + keepPreviousData agar paginasi mulus tanpa layar berkedip
  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["riwayat-koreksi-saldo", page, appliedSearch],
    networkMode: "offlineFirst",
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";

      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
        search: appliedSearch,
      });

      const start = performance.now();

      try {
        const res = await fetch(
          `/api/management/edit-saldo?${params.toString()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal,
          },
        );

        // Guard content-type mencegah crash JSON.parse jika server membalas HTML
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error(
            res.status === 404
              ? "Endpoint /api/management/edit-saldo tidak ditemukan (404)."
              : "Sesi berakhir atau server mengembalikan respons tidak valid.",
          );
        }

        const result = await res.json();
        if (!res.ok) {
          throw new Error(
            result.error || "Gagal mengambil riwayat koreksi saldo",
          );
        }

        reportNetworkSuccess(performance.now() - start);
        return {
          adjustments: Array.isArray(result.data)
            ? (result.data as SaldoAdjustmentItem[])
            : [],
          pagination: {
            totalPages: Number(result.pagination?.totalPages) || 1,
            totalData: Number(result.pagination?.totalData) || 0,
          },
        };
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        if (err instanceof TypeError) {
          reportNetworkFailure();
        }
        throw err;
      }
    },
  });

  const adjustments = Array.isArray(data?.adjustments) ? data.adjustments : [];
  const pagination = data?.pagination || { totalPages: 1, totalData: 0 };
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const handleManualRefresh = async () => {
    if (isOffline) {
      toast.info("Sedang offline. Menampilkan data cache terakhir.");
      return;
    }
    const res = await refetch();
    if (res.isError) {
      toast.error((res.error as Error)?.message || "Gagal menyegarkan data");
    } else {
      toast.success("Data riwayat koreksi diperbarui");
    }
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      <AdjustmentHeader
        isOffline={isOffline}
        isFetching={isFetching}
        onRefresh={handleManualRefresh}
      />

      <AdjustmentFilterBar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onClearSearch={() => {
          setSearchInput("");
          setAppliedSearch("");
          setPage(1);
        }}
        totalData={pagination.totalData}
      />

      <div
        className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs transition-opacity ${
          isFetching ? "opacity-75" : "opacity-100"
        }`}
      >
        <AdjustmentTable
          adjustments={adjustments}
          page={page}
          limit={LIMIT}
          appliedSearch={appliedSearch}
          isLoading={isLoading}
          isError={isError}
          errorMessage={(error as Error)?.message}
          isOffline={isOffline}
          onRetry={handleManualRefresh}
        />

        {!isLoading && adjustments.length > 0 && (
          <AdjustmentPagination
            page={page}
            totalPages={totalPages}
            isFetching={isFetching}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}
