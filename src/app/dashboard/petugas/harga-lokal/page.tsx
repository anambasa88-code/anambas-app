"use client";

import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tag, RefreshCw, WifiOff } from "lucide-react";

import type {
  BarangMaster,
  HargaLokalItem,
  HargaLokalQueryResult,
} from "@/types/transaksi";
import { useNetwork } from "@/context/NetworkContext";
import {
  STORE_HARGA,
  getMasterData,
  saveMasterData,
} from "@/lib/offlineQueue";
import HargaLokalTable from "@/components/petugas/harga-lokal/HargaLokalTable";
import HargaLokalModal from "@/components/petugas/harga-lokal/HargaLokalModal";

export default function HargaLokalPage() {
  const { canMutateOnline } = useNetwork();

  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("SEMUA");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedBarang, setSelectedBarang] = useState<BarangMaster | null>(
    null,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(searchInput.trim().toLowerCase());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, refetch } =
    useQuery<HargaLokalQueryResult>({
      queryKey: ["petugas-harga-lokal"],
      networkMode: "offlineFirst",
      staleTime: 1000 * 60 * 3,
      refetchOnWindowFocus: false,
      queryFn: async ({ signal }) => {
        if (!canMutateOnline) {
          const cachedMaster = await getMasterData<BarangMaster>(STORE_HARGA);
          if (Array.isArray(cachedMaster) && cachedMaster.length > 0) {
            const derivedLokal: HargaLokalItem[] = cachedMaster
              .filter(
                (item) =>
                  item.harga_lokal !== null && item.harga_lokal !== undefined,
              )
              .map((item) => ({
                barang_id: Number(item.id_barang),
                harga_lokal: Number(item.harga_lokal),
              }));

            return {
              masterData: cachedMaster,
              hargaLokalData: derivedLokal,
            };
          }
        }

        try {
          const token =
            typeof window !== "undefined"
              ? localStorage.getItem("bs_token")
              : "";
          const headers = { Authorization: `Bearer ${token}` };

          const [masterRes, lokalRes] = await Promise.all([
            fetch("/api/master-data/master-sampah", { headers, signal }),
            fetch("/api/users/petugas/harga-lokal", { headers, signal }),
          ]);

          if (!masterRes.ok || !lokalRes.ok) {
            throw new Error("Gagal memuat data harga lokal unit");
          }

          const [masterJson, lokalJson] = await Promise.all([
            masterRes.json(),
            lokalRes.json(),
          ]);

          const rawMaster = masterJson?.data?.data ?? masterJson?.data ?? [];
          const rawLokal = lokalJson?.data ?? [];

          const safeMaster: BarangMaster[] = Array.isArray(rawMaster)
            ? rawMaster
            : [];
          const safeLokal: HargaLokalItem[] = Array.isArray(rawLokal)
            ? rawLokal
            : [];

          // Sinkronkan snapshot STORE_HARGA agar halaman Setor tetap akurat saat offline
          if (safeMaster.length > 0) {
            const lokalLookup = new Map<number, number>();
            safeLokal.forEach((l) => {
              lokalLookup.set(Number(l.barang_id), Number(l.harga_lokal));
            });

            const mergedSnapshot: BarangMaster[] = safeMaster.map((item) => {
              const idBarang = Number(item.id_barang);
              const hargaLokal = lokalLookup.has(idBarang)
                ? lokalLookup.get(idBarang)!
                : (item.harga_lokal ?? null);

              return {
                ...item,
                id_barang: idBarang,
                harga_lokal: hargaLokal,
                harga_aktif:
                  hargaLokal !== null && hargaLokal !== undefined
                    ? hargaLokal
                    : Number(item.harga_pusat || 0),
              };
            });

            await saveMasterData(STORE_HARGA, mergedSnapshot);
          }

          return {
            masterData: safeMaster,
            hargaLokalData: safeLokal,
          };
        } catch (err) {
          const cachedMaster = await getMasterData<BarangMaster>(STORE_HARGA);
          if (Array.isArray(cachedMaster) && cachedMaster.length > 0) {
            const derivedLokal: HargaLokalItem[] = cachedMaster
              .filter(
                (item) =>
                  item.harga_lokal !== null && item.harga_lokal !== undefined,
              )
              .map((item) => ({
                barang_id: Number(item.id_barang),
                harga_lokal: Number(item.harga_lokal),
              }));

            return {
              masterData: cachedMaster,
              hargaLokalData: derivedLokal,
            };
          }
          throw err;
        }
      },
    });

  const masterData = Array.isArray(data?.masterData) ? data.masterData : [];
  const hargaLokalData = Array.isArray(data?.hargaLokalData)
    ? data.hargaLokalData
    : [];

  const lokalMap = useMemo(() => {
    const map = new Map<number, HargaLokalItem>();
    hargaLokalData.forEach((item) => {
      map.set(Number(item.barang_id), item);
    });
    return map;
  }, [hargaLokalData]);

  const filteredData = useMemo<BarangMaster[]>(() => {
    return masterData.filter((item) => {
      const matchCategory =
        activeTab === "SEMUA" || item.kategori_utama === activeTab;
      const matchSearch =
        !appliedSearch ||
        String(item.nama_barang || "")
          .toLowerCase()
          .includes(appliedSearch);
      return matchCategory && matchSearch;
    });
  }, [masterData, activeTab, appliedSearch]);

  const handleOpenModal = (barang: BarangMaster) => {
    if (!canMutateOnline) {
      toast.error(
        "Pengaturan harga lokal membutuhkan koneksi internet stabil.",
      );
      return;
    }
    setSelectedBarang(barang);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedBarang(null);
  };

  const handleManualRefresh = async () => {
    if (!canMutateOnline) {
      toast.warning("Sedang offline. Menampilkan data harga cache terakhir.");
      return;
    }
    const res = await refetch();
    if (res.isError) {
      toast.error("Gagal menyegarkan data harga");
    } else {
      toast.success("Data harga diperbarui");
    }
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
                Harga Lokal Unit
              </h1>
              {!canMutateOnline && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60">
                  <WifiOff size={11} />
                  Mode Offline
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Kelola harga beli sampah khusus unit sesuai rentang batas bawah
              dan atas dari pusat.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleManualRefresh}
          disabled={isFetching || !canMutateOnline}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw
            size={13}
            className={isFetching ? "animate-spin text-emerald-600" : ""}
          />
          <span>Refresh</span>
        </button>
      </div>

      <HargaLokalTable
        items={filteredData}
        lokalMap={lokalMap}
        totalLokalCount={hargaLokalData.length}
        isLoading={isLoading}
        canMutateOnline={canMutateOnline}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onClearSearch={() => {
          setSearchInput("");
          setAppliedSearch("");
        }}
        onSelectBarang={handleOpenModal}
      />

      <HargaLokalModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        barang={selectedBarang}
        currentLokal={
          lokalMap.get(Number(selectedBarang?.id_barang))?.harga_lokal
        }
      />
    </div>
  );
}
