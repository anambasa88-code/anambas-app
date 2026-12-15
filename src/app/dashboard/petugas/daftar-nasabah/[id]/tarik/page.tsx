"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ConfirmTarikModal from "@/components/petugas/tarik/ConfirmTarikModal";
import {
  ArrowLeft,
  Wallet,
  ArrowDownCircle,
  FileText,
  AlertCircle,
  CheckCircle2,
  User,
  Loader2,
  WifiOff,
  ShieldCheck,
  Banknote,
  Receipt,
  Info,
} from "lucide-react";
import {
  queueTransaction,
  getMasterData,
  STORE_NASABAH,
} from "@/lib/offlineQueue";
import { useNetwork } from "@/context/NetworkContext";
import type { NasabahMaster, TarikPayload } from "@/types/transaksi";

const MAX_TARIK = 999_999_999;

const formatRp = (n: number | string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(n) || 0);

const formatNum = (n: number | string) =>
  new Intl.NumberFormat("id-ID").format(Number(n) || 0);

function LoadingSkeleton() {
  return (
    <div className="p-5 md:p-6 w-full space-y-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
          <div className="h-3.5 w-72 bg-slate-200/70 dark:bg-slate-800/70 rounded-md" />
        </div>
        <div className="h-9 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="h-52 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5" />
          <div className="flex-1 min-h-[180px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5" />
        </div>
        <div className="lg:col-span-7">
          <div className="h-[420px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5" />
        </div>
      </div>
    </div>
  );
}

function ErrorState({
  message,
  onBack,
}: {
  message?: string;
  onBack: () => void;
}) {
  return (
    <div className="p-5 md:p-6 w-full">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs p-10 text-center max-w-md mx-auto mt-10">
        <div className="w-12 h-12 bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/60 rounded-xl flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
        </div>
        <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
          Nasabah Tidak Ditemukan
        </h2>
        <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 mb-5">
          {message ||
            "Data nasabah tidak tersedia atau telah dihapus dari sistem."}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Daftar Nasabah
        </button>
      </div>
    </div>
  );
}

export default function TarikNasabahPage() {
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

  const [displayJumlah, setDisplayJumlah] = useState("");
  const [formData, setFormData] = useState({
    jumlah_tarik: 0,
    catatan_tarik: "",
  });
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmData, setConfirmData] = useState<{
    nasabah_name: string;
    saldo_nasabah: number;
    jumlah_tarik: number;
    catatan_tarik: string;
  } | null>(null);

  // TanStack Query offlineFirst + fallback ke cache IndexedDB STORE_NASABAH saat sinyal terputus
  const {
    data: nasabah,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["petugas-detail-nasabah", id, isOffline],
    enabled: Boolean(id),
    networkMode: "offlineFirst",
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      if (!id) throw new Error("ID nasabah tidak valid");

      const readOfflineNasabah = async () => {
        const cachedList = await getMasterData<NasabahMaster>(STORE_NASABAH);
        const found = (Array.isArray(cachedList) ? cachedList : []).find(
          (n) => Number(n.id_user) === Number(id),
        );
        if (!found) {
          throw new Error(
            "Data nasabah belum tersedia di cache offline. Hubungkan ke internet terlebih dahulu.",
          );
        }
        return {
          nama: found.nama_lengkap || found.nickname || "Tanpa Nama",
          nik: found.nik || "-",
          saldo: Number(found.total_saldo || 0),
          isFromOfflineCache: true,
        };
      };

      if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        return readOfflineNasabah();
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";
      const start = performance.now();

      try {
        const res = await fetch(`/api/users/petugas/detail-nasabah/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });
        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.error || "Gagal memuat data nasabah");
        }
        const d = result.nasabah as NasabahMaster | undefined;
        if (!d) {
          throw new Error("Data nasabah tidak ditemukan");
        }

        reportNetworkSuccess(performance.now() - start);
        return {
          nama: d.nama_lengkap || d.nickname || "Tanpa Nama",
          nik: d.nik || "-",
          saldo: Number(d.total_saldo || 0),
          isFromOfflineCache: false,
        };
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        reportNetworkFailure();
        return readOfflineNasabah();
      }
    },
  });

  // Mutasi Penarikan: Idempotency UUID v4 + dukungan antrean offline (TARIK)
  const tarikMutation = useMutation({
    networkMode: "offlineFirst",
    mutationFn: async (payload: TarikPayload) => {
      const localId = crypto.randomUUID();

      if (!canMutateOnline) {
        await queueTransaction(payload, "TARIK", localId);
        return { offlineQueued: true };
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : "";
      const start = performance.now();

      try {
        const res = await fetch("/api/transaksi/tarik", {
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
          // Error validasi (misal saldo kurang di server) jangan masuk antrean offline
          if (res.status >= 400 && res.status < 500) {
            throw new Error(
              result.error || "Gagal memproses penarikan saldo",
            );
          }
          throw new Error(result.error || "Server error");
        }

        reportNetworkSuccess(performance.now() - start);
        return { offlineQueued: false, data: result };
      } catch (err) {
        if (err instanceof TypeError) {
          reportNetworkFailure();
          await queueTransaction(payload, "TARIK", localId);
          return { offlineQueued: true };
        }
        throw err;
      }
    },
    onSuccess: async (result) => {
      setShowConfirm(false);
      setFormData({ jumlah_tarik: 0, catatan_tarik: "" });
      setDisplayJumlah("");

      if (result?.offlineQueued) {
        toast.success(
          "Penarikan masuk antrean offline dan akan disinkronkan otomatis saat sinyal stabil.",
        );
      } else {
        toast.success("Penarikan saldo nasabah berhasil dicatat");
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["petugas-detail-nasabah", id],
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
    onError: (err: Error) => {
      setShowConfirm(false);
      toast.error(err.message || "Terjadi kesalahan saat memproses penarikan");
    },
  });

  const handleJumlahChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    if (!raw) {
      setDisplayJumlah("");
      setFormData((prev) => ({ ...prev, jumlah_tarik: 0 }));
      return;
    }

    // Batasi maksimal 9 digit (Rp 999.999.999) agar aman dari overflow numerik
    const limitedRaw = raw.slice(0, 9);
    const numericValue = Math.min(parseInt(limitedRaw, 10) || 0, MAX_TARIK);

    setDisplayJumlah(numericValue > 0 ? formatNum(numericValue) : "");
    setFormData((prev) => ({ ...prev, jumlah_tarik: numericValue }));
  };

  const handleSelectPreset = (nominal: number) => {
    setDisplayJumlah(formatNum(nominal));
    setFormData((prev) => ({ ...prev, jumlah_tarik: nominal }));
  };

  const handleOpenConfirm = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!nasabah) return;

    if (formData.jumlah_tarik <= 0) {
      toast.error("Masukkan nominal penarikan yang valid");
      return;
    }
    if (formData.jumlah_tarik > nasabah.saldo) {
      toast.error(`Saldo tidak mencukupi. Maksimal ${formatRp(nasabah.saldo)}`);
      return;
    }

    setConfirmData({
      nasabah_name: nasabah.nama,
      saldo_nasabah: nasabah.saldo,
      jumlah_tarik: formData.jumlah_tarik,
      catatan_tarik: formData.catatan_tarik.trim(),
    });
    setShowConfirm(true);
  };

  const handleConfirmTarik = () => {
    if (tarikMutation.isPending || !id) return;
    tarikMutation.mutate({
      nasabah_id: parseInt(id, 10),
      jumlah_tarik: formData.jumlah_tarik,
      catatan_tarik: formData.catatan_tarik.trim(),
      waktu: new Date().toISOString(),
    });
  };

  if (isLoading) return <LoadingSkeleton />;
  if (isError || !nasabah) {
    return (
      <ErrorState
        message={(error as Error)?.message}
        onBack={() => router.back()}
      />
    );
  }

  const saldoAkhir = Math.max(0, nasabah.saldo - formData.jumlah_tarik);
  const isOverLimit = formData.jumlah_tarik > nasabah.saldo;
  const isValid =
    formData.jumlah_tarik > 0 && formData.jumlah_tarik <= nasabah.saldo;

  const quickNominals = [20000, 50000, 100000, 200000, 500000];

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Penarikan Saldo Nasabah
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                !canMutateOnline
                  ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400"
                  : "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  !canMutateOnline ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
              {isOffline
                ? "Mode Offline (Antrean)"
                : isDegraded
                  ? "Sinyal Lambat (Antrean)"
                  : "Server Terhubung"}
            </span>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Pencairan saldo tabungan sampah tunai dengan pencatatan audit waktu
            aktual
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.back()}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
          Kembali
        </button>
      </div>

      {!canMutateOnline && (
        <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 rounded-xl p-4 flex items-start gap-3">
          <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[13px] font-semibold text-amber-800 dark:text-amber-300">
              {isOffline
                ? "Perangkat Sedang Offline"
                : "Koneksi Internet Tidak Stabil"}
            </p>
            <p className="text-[12px] text-amber-700 dark:text-amber-400 mt-0.5">
              Transaksi penarikan tetap dapat dicatat dan akan disimpan ke
              antrean lokal perangkat untuk disinkronkan otomatis saat koneksi
              kembali stabil. Pastikan saldo mengacu pada catatan terakhir yang
              valid.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs p-4 md:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Informasi Rekening
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 text-[11px] font-medium">
                <ShieldCheck className="w-3 h-3" />
                {nasabah.isFromOfflineCache ? "Cache Lokal" : "Terverifikasi"}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-slate-900 dark:text-white truncate">
                  {nasabah.nama}
                </p>
                <p className="text-[12px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                  NIK: {nasabah.nik}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-sky-200/70 dark:border-sky-900/50 bg-sky-50/50 dark:bg-sky-950/20 p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-700 dark:text-sky-400">
                  <Wallet className="w-3.5 h-3.5" />
                  Saldo Aktif Tersedia
                </div>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  ID #{id}
                </span>
              </div>
              <p className="text-[22px] font-bold text-sky-700 dark:text-sky-400 tabular-nums tracking-tight mt-1">
                {formatRp(nasabah.saldo)}
              </p>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs p-4 md:p-5 space-y-4">
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Receipt className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                  Ringkasan Mutasi Saldo
                </h2>
              </div>

              <div className="space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>Saldo Awal</span>
                  <span className="font-medium text-slate-900 dark:text-slate-200 tabular-nums">
                    {formatRp(nasabah.saldo)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>Nominal Penarikan</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      formData.jumlah_tarik > 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-slate-400"
                    }`}
                  >
                    - {formatRp(formData.jumlah_tarik)}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Estimasi Sisa Saldo
                  </span>
                  <span
                    className={`text-[15px] font-bold tabular-nums ${
                      isOverLimit
                        ? "text-red-600 dark:text-red-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {isOverLimit ? "Melebihi Saldo" : formatRp(saldoAkhir)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-3 flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Pastikan uang tunai yang diserahkan kepada nasabah sesuai dengan
                nominal penarikan di atas sebelum konfirmasi.
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleOpenConfirm}
          className="lg:col-span-7 flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs p-4 md:p-5 space-y-5"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-2">
                <Banknote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  Formulir Pencairan Dana
                </h2>
              </div>
              {nasabah.saldo > 0 && (
                <button
                  type="button"
                  disabled={tarikMutation.isPending}
                  onClick={() => handleSelectPreset(nasabah.saldo)}
                  className="px-2.5 py-1 rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-[11px] font-medium hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Tarik Semua Saldo
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="nominal-tarik"
                className="block text-[12px] font-medium text-slate-700 dark:text-slate-300"
              >
                Jumlah Penarikan (IDR) <span className="text-red-500">*</span>
              </label>

              <div
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border bg-slate-50/50 dark:bg-slate-950/50 transition-colors ${
                  isOverLimit
                    ? "border-red-400 dark:border-red-800 ring-2 ring-red-500/10"
                    : isValid
                      ? "border-emerald-500/70 dark:border-emerald-700 ring-2 ring-emerald-500/10"
                      : "border-slate-200/80 dark:border-slate-800 focus-within:border-emerald-500"
                }`}
              >
                <span className="text-[16px] font-semibold text-slate-400 select-none">
                  Rp
                </span>
                <input
                  id="nominal-tarik"
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  required
                  disabled={tarikMutation.isPending}
                  value={displayJumlah}
                  onChange={handleJumlahChange}
                  placeholder="0"
                  className="w-full bg-transparent text-[26px] font-bold text-slate-900 dark:text-white tabular-nums outline-none placeholder:text-slate-300 dark:placeholder:text-slate-700 disabled:opacity-50"
                />
              </div>

              <div className="min-h-[20px]">
                {isOverLimit ? (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-red-600 dark:text-red-400 tabular-nums">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Nominal melebihi batas saldo tersedia (
                    {formatRp(nasabah.saldo)})
                  </p>
                ) : isValid ? (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Nominal valid. Sisa saldo setelah transaksi:{" "}
                    {formatRp(saldoAkhir)}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Masukkan angka nominal penarikan atau pilih pecahan cepat di
                    bawah.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Nominal Cepat
              </span>
              <div className="flex flex-wrap gap-2">
                {quickNominals.map((nominal) => {
                  const isSelected = formData.jumlah_tarik === nominal;
                  const isDisabled =
                    tarikMutation.isPending || nominal > nasabah.saldo;

                  return (
                    <button
                      key={nominal}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelectPreset(nominal)}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] font-medium tabular-nums transition-colors ${
                        isSelected
                          ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                          : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      } disabled:opacity-35 disabled:cursor-not-allowed`}
                    >
                      Rp {formatNum(nominal)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="catatan-tarik"
                className="flex items-center gap-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-300"
              >
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                Catatan Transaksi
                <span className="text-[11px] font-normal text-slate-400">
                  (Opsional)
                </span>
              </label>
              <textarea
                id="catatan-tarik"
                rows={3}
                maxLength={200}
                disabled={tarikMutation.isPending}
                value={formData.catatan_tarik}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    catatan_tarik: e.target.value,
                  }))
                }
                placeholder="Contoh: Pencairan tabungan rutin bulan ini..."
                className="w-full rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 px-3.5 py-2.5 text-[12px] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 outline-none focus:border-emerald-500 transition-colors resize-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={tarikMutation.isPending}
              onClick={() => router.back()}
              className="px-4 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isValid || tarikMutation.isPending}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-medium transition-colors shadow-2xs disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:border-slate-200 dark:disabled:border-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              {tarikMutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <ArrowDownCircle className="w-3.5 h-3.5" />
                  {canMutateOnline
                    ? "Konfirmasi Penarikan"
                    : "Simpan ke Antrean Offline"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <ConfirmTarikModal
        isOpen={showConfirm}
        onClose={() => {
          if (!tarikMutation.isPending) setShowConfirm(false);
        }}
        onConfirm={handleConfirmTarik}
        data={confirmData}
        loading={tarikMutation.isPending}
      />
    </div>
  );
}
