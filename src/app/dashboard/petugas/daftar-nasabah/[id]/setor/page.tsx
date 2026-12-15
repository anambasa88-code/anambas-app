"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ConfirmSetorModal from "@/components/petugas/setor/ConfirmSetorModal";
import CategoryTabs from "@/components/petugas/setor/CategoryTabs";
import BarangRow from "@/components/petugas/setor/BarangRow";
import ItemDetailSheet from "@/components/petugas/setor/ItemDetailSheet";
import Cart from "@/components/petugas/setor/Cart";
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  User,
  PackageX,
  WifiOff,
  X,
} from "lucide-react";
import {
  queueTransaction,
  getMasterData,
  STORE_NASABAH,
  STORE_HARGA,
} from "@/lib/offlineQueue";
import { useNetwork } from "@/context/NetworkContext";
import type {
  NasabahMaster,
  BarangMaster,
  CartItem,
  SetorPayload,
} from "@/types/transaksi";

export default function InputSetorPage() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    isOffline,
    isDegraded,
    canMutateOnline,
    reportNetworkSuccess,
    reportNetworkFailure,
  } = useNetwork();

  const [activeCategory, setActiveCategory] = useState("SEMUA");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [metodeBayar, setMetodeBayar] = useState("TABUNG");
  const [catatan, setCatatan] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedBarang, setSelectedBarang] = useState<BarangMaster | null>(
    null,
  );
  const [tempItem, setTempItem] = useState({
    berat: "",
    tipe_harga: "SISTEM",
    harga_manual: "",
    tipe_setoran: "COMMUNITY",
  });

  const [showCart, setShowCart] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Debounce 400ms agar filter lokal tidak memicu re-render berulang saat mengetik cepat
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(searchInput.trim().toLowerCase());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // TanStack Query offlineFirst + fallback langsung ke IndexedDB saat offline/sinyal putus
  const { data: initialData, isLoading: loadingData } = useQuery({
    queryKey: ["input-setor-init", id, isOffline],
    enabled: Boolean(id),
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      if (!id) return { nasabah: null, barangList: [] as BarangMaster[] };

      const readOfflineCache = async () => {
        const [cachedNasabah, cachedHarga] = await Promise.all([
          getMasterData<NasabahMaster>(STORE_NASABAH),
          getMasterData<BarangMaster>(STORE_HARGA),
        ]);
        const target = (Array.isArray(cachedNasabah) ? cachedNasabah : []).find(
          (n) => Number(n.id_user) === Number(id),
        );
        return {
          nasabah: target || { nama_lengkap: `Nasabah #${id}` },
          barangList: Array.isArray(cachedHarga) ? cachedHarga : [],
        };
      };

      if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        return readOfflineCache();
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";
      const headers = { Authorization: `Bearer ${token}` };
      const start = performance.now();

      try {
        const [resN, resB] = await Promise.all([
          fetch(`/api/users/petugas/detail-nasabah/${id}`, { headers, signal }),
          fetch("/api/master-data/master-sampah", { headers, signal }),
        ]);

        if (!resN.ok || !resB.ok) {
          throw new Error("Gagal memuat data nasabah dan katalog sampah");
        }

        reportNetworkSuccess(performance.now() - start);
        const [nData, bData] = await Promise.all([resN.json(), resB.json()]);
        const rawBarang = bData?.data?.data ?? bData?.data ?? [];

        return {
          nasabah: (nData?.nasabah as NasabahMaster) || null,
          barangList: Array.isArray(rawBarang)
            ? (rawBarang as BarangMaster[])
            : [],
        };
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        reportNetworkFailure();
        toast.info("Koneksi lambat/terputus, menggunakan cache offline");
        return readOfflineCache();
      }
    },
  });

  const nasabah = initialData?.nasabah || null;
  const barangList = Array.isArray(initialData?.barangList)
    ? initialData.barangList
    : [];

  // Mutasi Setoran: UUID v4 tetap untuk X-Idempotency-Key + fallback queue saat jaringan gagal
  const setorMutation = useMutation({
    networkMode: "offlineFirst",
    mutationFn: async (payload: SetorPayload) => {
      const localId = crypto.randomUUID();

      if (!canMutateOnline) {
        await queueTransaction(payload, "SETOR", localId);
        return { offlineQueued: true };
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";
      const start = performance.now();

      try {
        const res = await fetch("/api/transaksi/setor", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Idempotency-Key": localId,
          },
          body: JSON.stringify(payload),
        });

        const result = await res.json();
        if (!res.ok) {
          // Error validasi 4xx dari server jangan masuk antrean offline agar tidak loop gagal saat sync
          if (res.status >= 400 && res.status < 500) {
            throw new Error(
              result.error || "Gagal memproses transaksi setoran",
            );
          }
          throw new Error(result.error || "Server error");
        }

        reportNetworkSuccess(performance.now() - start);
        return { offlineQueued: false, data: result };
      } catch (err) {
        // TypeError menandakan koneksi terputus saat request berjalan -> selamatkan ke antrean
        if (err instanceof TypeError) {
          reportNetworkFailure();
          await queueTransaction(payload, "SETOR", localId);
          return { offlineQueued: true };
        }
        throw err;
      }
    },
    onSuccess: async (result) => {
      setCart([]);
      setCatatan("");
      setShowConfirmModal(false);

      if (result?.offlineQueued) {
        toast.success(
          "Transaksi disimpan ke antrean offline dan akan disinkronkan otomatis saat sinyal stabil.",
        );
      } else {
        toast.success("Transaksi setoran berhasil disimpan");
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["petugas-detail-nasabah", String(id)],
          }),
          queryClient.invalidateQueries({
            queryKey: ["petugas-nasabah"],
          }),
          queryClient.invalidateQueries({
            queryKey: ["transaksi-riwayat"],
          }),
        ]);
      }

      router.push(`/dashboard/petugas/detail-nasabah/${id}`);
    },
    onError: (error: Error) => {
      setShowConfirmModal(false);
      toast.error(error.message || "Terjadi kesalahan saat menyimpan setoran");
    },
  });

  const handleBarangClick = (barang: BarangMaster) => {
    setSelectedBarang(barang);
    setTempItem((prev) => ({
      ...prev,
      berat: "",
      tipe_harga: "SISTEM",
      harga_manual: "",
    }));
  };

  const getHargaByTipe = (tipe: string): number | null => {
    if (!selectedBarang) return 0;
    if (tipe === "SISTEM") {
      return Number(selectedBarang.harga_pusat ?? selectedBarang.harga_aktif);
    }
    if (tipe === "LOKAL") {
      return selectedBarang.harga_lokal
        ? Number(selectedBarang.harga_lokal)
        : null;
    }
    return Number(tempItem.harga_manual) || 0;
  };

  const addToCart = () => {
    if (!selectedBarang) {
      toast.error("Pilih barang terlebih dahulu");
      return;
    }

    const beratNum = parseFloat(tempItem.berat);
    if (!tempItem.berat || isNaN(beratNum) || beratNum <= 0) {
      toast.error("Isi berat barang dengan benar");
      return;
    }

    const rawHarga =
      tempItem.tipe_harga === "CUSTOM"
        ? Number(tempItem.harga_manual)
        : getHargaByTipe(tempItem.tipe_harga);

    const hargaDeal = Number(rawHarga);

    if (rawHarga === null || isNaN(hargaDeal) || hargaDeal <= 0) {
      toast.error("Harga tidak valid atau belum ditetapkan");
      return;
    }

    if (tempItem.tipe_harga === "CUSTOM") {
      const batasBawah = Number(selectedBarang.batas_bawah || 0);
      const batasAtas = Number(selectedBarang.batas_atas || 0);
      if (hargaDeal < batasBawah || hargaDeal > batasAtas) {
        toast.error(
          `Harga Rp${hargaDeal.toLocaleString("id-ID")} di luar rentang (Rp${batasBawah.toLocaleString("id-ID")} - Rp${batasAtas.toLocaleString("id-ID")})`,
        );
        return;
      }
    }

    setCart((prev) => [
      ...prev,
      {
        barang_id: selectedBarang.id_barang,
        nama_barang: selectedBarang.nama_barang,
        berat: beratNum,
        tipe_setoran: tempItem.tipe_setoran,
        tipe_harga: tempItem.tipe_harga,
        harga_manual: Number(tempItem.harga_manual) || 0,
        harga_deal: hargaDeal,
        total_rp: hargaDeal * beratNum,
      },
    ]);

    setSelectedBarang(null);
    setTempItem((prev) => ({ ...prev, berat: "", harga_manual: "" }));
    toast.success(`${selectedBarang.nama_barang} ditambahkan ke keranjang`);
  };

  const submitSemuaSetoran = () => {
    if (setorMutation.isPending) return;
    if (cart.length === 0) {
      toast.error("Keranjang setoran masih kosong");
      return;
    }

    const tipeSetoranUtama = cart[0]?.tipe_setoran || "COMMUNITY";
    setorMutation.mutate({
      nasabah_id: Number(id),
      metode_bayar: metodeBayar,
      catatan_petugas: catatan.trim(),
      tipe_setoran: tipeSetoranUtama,
      waktu: new Date().toISOString(),
      items: cart.map((item) => ({
        barang_id: item.barang_id,
        berat: Number(item.berat),
        tipe_harga: item.tipe_harga,
        harga_manual: Number(item.harga_manual) || 0,
        tipe_setoran: item.tipe_setoran || tipeSetoranUtama,
      })),
    });
  };

  const removeFromCart = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalTransaksi = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.total_rp || 0), 0),
    [cart],
  );

  const filteredBarang = useMemo(() => {
    return barangList.filter((b) => {
      const matchCategory =
        activeCategory === "SEMUA" || b.kategori_utama === activeCategory;
      const matchSearch =
        !appliedSearch ||
        String(b.nama_barang || "")
          .toLowerCase()
          .includes(appliedSearch);
      return matchCategory && matchSearch;
    });
  }, [barangList, activeCategory, appliedSearch]);

  const sharedCartProps = {
    cart,
    onRemoveItem: removeFromCart,
    metodeBayar,
    onMetodeBayarChange: setMetodeBayar,
    catatan,
    onCatatanChange: setCatatan,
    totalTransaksi,
    loading: setorMutation.isPending,
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5 pb-24 lg:pb-6">
      <div className="flex items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Kembali"
            className="p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
                Input Setoran Sampah
              </h1>
              {!canMutateOnline && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60 shrink-0">
                  <WifiOff size={11} />
                  {isDegraded ? "Sinyal Lambat (Antrean)" : "Mode Offline"}
                </span>
              )}
            </div>

            {loadingData ? (
              <div className="h-3.5 w-40 bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse mt-1" />
            ) : (
              <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
                <User
                  size={12}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0"
                />
                <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                  {nasabah?.nama_lengkap || "Nasabah tidak ditemukan"}
                </span>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCart(true)}
          className="relative inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-600/20 bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-medium transition-colors lg:hidden shrink-0"
        >
          <ShoppingCart size={15} />
          <span>Keranjang</span>
          {cart.length > 0 && (
            <span className="min-w-5 h-5 px-1.5 bg-white text-emerald-700 text-[11px] font-semibold tabular-nums rounded-full flex items-center justify-center">
              {cart.length}
            </span>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Cari nama jenis sampah..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-emerald-500 dark:focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all shadow-2xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                }}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <CategoryTabs
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
          />

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Jenis Sampah
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Harga Satuan / kg
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-y-auto max-h-[60vh]">
              {loadingData ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-44 bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                      <div className="h-2.5 w-20 bg-slate-100 dark:bg-slate-800/60 rounded-md animate-pulse" />
                    </div>
                    <div className="h-4 w-20 bg-slate-200/70 dark:bg-slate-800 rounded-md animate-pulse" />
                  </div>
                ))
              ) : filteredBarang.length === 0 ? (
                <div className="py-16 px-4 flex flex-col items-center justify-center text-center">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
                    <PackageX size={20} />
                  </div>
                  <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                    Jenis sampah tidak ditemukan
                  </p>
                  <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                    Coba ubah kata kunci pencarian atau pilih tab kategori lain.
                  </p>
                </div>
              ) : (
                filteredBarang.map((b) => (
                  <BarangRow
                    key={b.id_barang}
                    barang={b}
                    isSelected={selectedBarang?.id_barang === b.id_barang}
                    onClick={handleBarangClick}
                  />
                ))
              )}
            </div>

            {!loadingData && filteredBarang.length > 0 && (
              <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  Menampilkan {filteredBarang.length} jenis sampah
                </p>
                {appliedSearch && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    Filter aktif: &ldquo;{appliedSearch}&rdquo;
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 sticky top-5">
          <Cart
            mode="panel"
            {...sharedCartProps}
            onCheckout={() => setShowConfirmModal(true)}
          />
        </div>
      </div>

      <div
        className={`fixed bottom-0 left-0 right-0 z-30 lg:hidden px-4 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 transition-transform duration-300 ${
          cart.length > 0 ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <button
          type="button"
          onClick={() => setShowCart(true)}
          className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold flex items-center justify-between shadow-sm active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-2.5">
            <span className="bg-white text-emerald-700 text-[11px] font-bold tabular-nums w-6 h-6 rounded-full flex items-center justify-center">
              {cart.length}
            </span>
            <span className="text-[13px]">Lihat Keranjang Setoran</span>
          </div>
          <span className="text-[13px] font-bold tabular-nums">
            {new Intl.NumberFormat("id-ID", {
              style: "currency",
              currency: "IDR",
              minimumFractionDigits: 0,
            }).format(totalTransaksi)}
          </span>
        </button>
      </div>

      {selectedBarang && (
        <ItemDetailSheet
          barang={selectedBarang}
          tempItem={tempItem}
          onTempItemChange={(changes: Partial<typeof tempItem>) =>
            setTempItem((prev) => ({ ...prev, ...changes }))
          }
          onAddToCart={addToCart}
          onClose={() => setSelectedBarang(null)}
        />
      )}

      <div className="lg:hidden">
        <Cart
          mode="drawer"
          isOpen={showCart}
          onClose={() => setShowCart(false)}
          {...sharedCartProps}
          onCheckout={() => {
            setShowCart(false);
            setShowConfirmModal(true);
          }}
        />
      </div>

      <ConfirmSetorModal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={submitSemuaSetoran}
        data={{
          nasabah_name: nasabah?.nama_lengkap,
          total_rp: totalTransaksi,
          items: cart,
          metode_bayar: metodeBayar,
          catatan_petugas: catatan,
        }}
        loading={setorMutation.isPending}
      />
    </div>
  );
}
