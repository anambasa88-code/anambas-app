"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Building2,
  Pencil,
  MapPin,
  Search,
  X,
  WifiOff,
} from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import UnitBankSampahModal from "@/components/admin/bank-sampah/UnitBankSampahModal";
import type { UnitBankSampahItem } from "@/types/admin-unit-bank-sampah";

const handleAuthRedirect = () => {
  if (typeof window !== "undefined") {
    localStorage.clear();
    window.location.href = "/auth/login";
  }
};

async function fetchUnitBankSampah({
  signal,
}: {
  signal?: AbortSignal;
}): Promise<UnitBankSampahItem[]> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
  if (!token) {
    handleAuthRedirect();
    throw new Error("Token tidak ditemukan, silakan login ulang");
  }

  const res = await fetch("/api/users/admin/unit-bank-sampah", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      handleAuthRedirect();
      throw new Error("Sesi berakhir, silakan login ulang");
    }
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody?.message || "Gagal mengambil data unit bank sampah"
    );
  }

  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : [];
}

export default function UnitBankSampahPage() {
  const queryClient = useQueryClient();
  const { isOnline, canMutateOnline } = useNetwork();
  const onlineReady = canMutateOnline ?? isOnline;

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editData, setEditData] = useState<UnitBankSampahItem | null>(null);

  // Menggunakan queryKey ["admin-units"] agar cache berbagi dengan filter dropdown Daftar Petugas
  const {
    data: allData = [],
    isLoading,
    isError,
    error,
  } = useQuery<UnitBankSampahItem[]>({
    queryKey: ["admin-units"],
    queryFn: fetchUnitBankSampah,
    networkMode: "offlineFirst",
    staleTime: 5 * 60 * 1000,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isError && error && onlineReady) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memuat data unit bank sampah"
      );
    }
  }, [isError, error, onlineReady]);

  const handleEdit = (item: UnitBankSampahItem) => {
    if (!onlineReady) {
      toast.warning("Ubah data unit bank sampah hanya tersedia saat online.");
      return;
    }
    setEditData(item);
    setShowModal(true);
  };

  const handleModalClose = (shouldRefresh?: boolean) => {
    setShowModal(false);
    setEditData(null);
    if (shouldRefresh) {
      queryClient.invalidateQueries({ queryKey: ["admin-units"] });
    }
  };

  const safeData = Array.isArray(allData) ? allData : [];
  const keyword = searchQuery.trim().toLowerCase();

  // Filter client-side instan tanpa menembak API ulang
  const filteredData = safeData.filter(
    (item) =>
      item.nama_unit?.toLowerCase().includes(keyword) ||
      item.alamat_unit?.toLowerCase().includes(keyword)
  );

  if (isLoading) {
    return (
      <div className="p-5 md:p-6 w-full">
        <div className="animate-pulse space-y-5">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-3.5 w-64 bg-slate-200/70 dark:bg-slate-800/70 rounded" />
            </div>
            <div className="h-9 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="h-9 bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200/70 dark:border-slate-800" />
            <div className="p-4 space-y-2.5">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Unit Bank Sampah
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 rounded-full shadow-2xs tabular-nums">
              {filteredData.length} Unit
            </span>
            {!onlineReady && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/50 rounded-full">
                <WifiOff className="w-3 h-3" />
                Mode Cache Offline
              </span>
            )}
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Daftar seluruh unit pengelola bank sampah yang terdaftar dalam sistem
          </p>
        </div>

        {/* Quick Search Input (Client-side Instant Filter) */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama unit atau desa..."
            className="w-full pl-8 pr-8 py-1.5 text-[12px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              title="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {filteredData.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl py-16 px-6 text-center space-y-3 shadow-2xs">
          <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mx-auto">
            <Building2 className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
              {searchQuery
                ? "Unit tidak ditemukan"
                : "Belum ada unit bank sampah"}
            </p>
            <p className="text-[12px] text-slate-400 mt-0.5">
              {searchQuery
                ? `Tidak ada hasil yang cocok dengan "${searchQuery}"`
                : "Hubungi developer untuk setup unit baru"}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
          {/* Table header */}
          <div className="grid grid-cols-[44px_1.2fr_1.8fr_64px] gap-4 px-4 py-2.5 border-b border-slate-200/70 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/50">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              No
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Nama Unit
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Alamat Lokasi
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider text-right">
              Aksi
            </span>
          </div>

          {/* Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredData.map((item, index) => (
              <div
                key={item.id_unit}
                className="grid grid-cols-[44px_1.2fr_1.8fr_64px] gap-4 items-center px-4 py-2.5 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors group"
              >
                {/* No */}
                <span className="text-[12px] font-medium text-slate-400 tabular-nums">
                  {index + 1}
                </span>

                {/* Nama Unit */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 rounded-md flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate">
                    {item.nama_unit}
                  </span>
                </div>

                {/* Alamat */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                    {item.alamat_unit || "-"}
                  </span>
                </div>

                {/* Aksi */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!onlineReady}
                    onClick={() => handleEdit(item)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    title={
                      !onlineReady
                        ? "Edit unit tidak tersedia saat offline"
                        : "Edit unit ini"
                    }
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <UnitBankSampahModal
          isOpen={showModal}
          onClose={handleModalClose}
          editData={editData}
        />
      )}
    </div>
  );
}
