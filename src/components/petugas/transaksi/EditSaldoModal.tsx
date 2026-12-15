"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  X,
  Loader2,
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  SlidersHorizontal,
  ShieldAlert,
  CheckCircle2,
  FileCheck2,
  WifiOff,
} from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import {
  queueTransaction,
  getMasterData,
  saveMasterData,
  STORE_NASABAH,
} from "@/lib/offlineQueue";
import type {
  EditSaldoPayload,
  JenisAksiSaldo,
  NasabahItem,
} from "@/types/nasabah";

const MAX_NOMINAL = 100_000_000;
const MIN_ALASAN_LENGTH = 15;
const HIGH_VALUE_THRESHOLD = 1_000_000;
const QUICK_AMOUNTS = [10_000, 25_000, 50_000, 100_000];

const ALASAN_PRESETS = [
  "Koreksi kesalahan input berat timbangan",
  "Penyesuaian selisih pencatatan transaksi",
  "Pembatalan transaksi setor ganda",
  "Hasil rekonsiliasi audit kas bulanan",
];

interface EditSaldoModalProps {
  isOpen: boolean;
  onClose?: () => void;
  nasabahId: number | string;
  nasabahNama?: string;
  nasabahSaldo?: number | string;
  onSuccess?: () => void;
}

const formatRupiah = (angka: number | string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(angka) || 0);

async function updateNasabahCacheBalance(
  nasabahId: number,
  deltaSaldo: number,
): Promise<void> {
  try {
    const cached = await getMasterData<NasabahItem>(STORE_NASABAH);
    if (!Array.isArray(cached) || cached.length === 0) return;

    const updated = cached.map((item) =>
      Number(item.id) === nasabahId
        ? { ...item, total_saldo: Math.max(0, Number(item.total_saldo || 0) + deltaSaldo) }
        : item,
    );
    await saveMasterData(STORE_NASABAH, updated);
  } catch {
    // Silent fallback jika IndexedDB tidak tersedia
  }
}

export default function EditSaldoModal({
  isOpen,
  onClose,
  nasabahId,
  nasabahNama,
  nasabahSaldo,
  onSuccess,
}: EditSaldoModalProps) {
  const queryClient = useQueryClient();
  const { isOffline, reportNetworkSuccess, reportNetworkFailure } =
    useNetwork();

  const [form, setForm] = useState<{
    jenis_aksi: JenisAksiSaldo;
    nominal: string;
    alasan: string;
  }>({
    jenis_aksi: "TAMBAH",
    nominal: "",
    alasan: "",
  });
  const [isConfirmed, setIsConfirmed] = useState(false);

  const mutation = useMutation<
    { _offline?: boolean; message?: string },
    Error,
    EditSaldoPayload
  >({
    mutationFn: async (payload) => {
      const localId = crypto.randomUUID();
      const deltaSaldo =
        payload.jenis_aksi === "TAMBAH" ? payload.nominal : -payload.nominal;

      // 1. Jika sedang offline, simpan ke antrean IndexedDB
      if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        await queueTransaction(payload, "ADJUSTMENT", localId);
        await updateNasabahCacheBalance(payload.nasabah_id, deltaSaldo);
        return { _offline: true };
      }

      const token = localStorage.getItem("bs_token");
      const start = performance.now();

      try {
        const res = await fetch("/api/management/edit-saldo", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Idempotency-Key": localId,
          },
          body: JSON.stringify(payload),
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(result.error || "Gagal melakukan penyesuaian saldo");
        }

        reportNetworkSuccess(performance.now() - start);
        await updateNasabahCacheBalance(payload.nasabah_id, deltaSaldo);
        return result;
      } catch (err) {
        // Fallback otomatis ke antrean offline jika jaringan terputus mendadak (TypeError)
        if (err instanceof TypeError) {
          reportNetworkFailure();
          await queueTransaction(payload, "ADJUSTMENT", localId);
          await updateNasabahCacheBalance(payload.nasabah_id, deltaSaldo);
          return { _offline: true };
        }
        throw err;
      }
    },
    onSuccess: (res) => {
      if (res?._offline) {
        toast.info(
          "Mode offline: Penyesuaian saldo disimpan di antrean dan akan disinkronkan otomatis.",
        );
      } else {
        toast.success("Penyesuaian saldo manual berhasil dicatat ke log audit");
      }
      queryClient.invalidateQueries({ queryKey: ["nasabah"] });
      queryClient.invalidateQueries({ queryKey: ["transaksi"] });
      queryClient.invalidateQueries({ queryKey: ["saldo-adjustments"] });
      setForm({ jenis_aksi: "TAMBAH", nominal: "", alasan: "" });
      setIsConfirmed(false);
      onSuccess?.();
      onClose?.();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  useEffect(() => {
    if (!isOpen) {
      setForm({ jenis_aksi: "TAMBAH", nominal: "", alasan: "" });
      setIsConfirmed(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !mutation.isPending) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, mutation.isPending, onClose]);

  if (!isOpen) return null;

  const nominalAngka =
    parseInt((form.nominal || "").replace(/[^0-9]/g, ""), 10) || 0;
  const saldoSaatIni = Number(nasabahSaldo || 0);
  const isTambah = form.jenis_aksi === "TAMBAH";
  const saldoSetelah = isTambah
    ? saldoSaatIni + nominalAngka
    : saldoSaatIni - nominalAngka;

  const isMinus = saldoSetelah < 0;
  const isHighValue = nominalAngka >= HIGH_VALUE_THRESHOLD;
  const alasanTrimmed = form.alasan.trim();
  const isAlasanValid = alasanTrimmed.length >= MIN_ALASAN_LENGTH;
  const sisaKarakterAlasan = Math.max(0, MIN_ALASAN_LENGTH - alasanTrimmed.length);

  const isFormReady =
    !mutation.isPending &&
    nominalAngka > 0 &&
    nominalAngka <= MAX_NOMINAL &&
    !isMinus &&
    isAlasanValid &&
    isConfirmed;

  const handleNominalChange = (rawVal: string | number) => {
    const clean = String(rawVal).replace(/[^0-9]/g, "");
    if (!clean) {
      setForm((prev) => ({ ...prev, nominal: "" }));
      setIsConfirmed(false);
      return;
    }

    const limitedRaw = clean.slice(0, 9);
    const numericValue = Math.min(parseInt(limitedRaw, 10) || 0, MAX_NOMINAL);

    setForm((prev) => ({
      ...prev,
      nominal:
        numericValue > 0
          ? new Intl.NumberFormat("id-ID").format(numericValue)
          : "",
    }));
    setIsConfirmed(false);
  };

  const handleJenisChange = (jenis: JenisAksiSaldo) => {
    setForm((prev) => ({ ...prev, jenis_aksi: jenis }));
    setIsConfirmed(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mutation.isPending) return;

    if (!nominalAngka || nominalAngka <= 0) {
      toast.error("Nominal harus diisi dan lebih dari Rp 0");
      return;
    }
    if (nominalAngka > MAX_NOMINAL) {
      toast.error(`Nominal maksimal ${formatRupiah(MAX_NOMINAL)}`);
      return;
    }
    if (isMinus) {
      toast.error("Saldo akhir tidak boleh minus");
      return;
    }
    if (!isAlasanValid) {
      toast.error(
        `Alasan audit wajib diisi minimal ${MIN_ALASAN_LENGTH} karakter`,
      );
      return;
    }
    if (!isConfirmed) {
      toast.error("Centang pernyataan konfirmasi audit terlebih dahulu");
      return;
    }

    mutation.mutate({
      nasabah_id: parseInt(String(nasabahId), 10),
      jenis_aksi: form.jenis_aksi,
      nominal: nominalAngka,
      alasan: alasanTrimmed,
      waktu: new Date().toISOString(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-saldo-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-[2px] animate-in fade-in duration-150"
      onClick={(e) =>
        e.target === e.currentTarget && !mutation.isPending && onClose?.()
      }
    >
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="shrink-0 flex items-start justify-between px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40">
              <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="edit-saldo-title"
                  className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  Penyesuaian Saldo Manual
                </h3>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-semibold uppercase tracking-wide">
                  Tercatat Audit
                </span>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-medium">
                    <WifiOff className="w-2.5 h-2.5" />
                    Antrean Offline
                  </span>
                )}
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[310px]">
                {nasabahNama ? `${nasabahNama} · ` : ""}
                Saldo aktif:{" "}
                <span className="font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatRupiah(saldoSaatIni)}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Banner Peringatan Sensitivitas Tinggi */}
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                <span className="font-semibold">Perhatian Otoritas Kas:</span>{" "}
                Perubahan saldo manual memengaruhi neraca keuangan secara
                langsung dan direkam permanen pada log audit beserta identitas
                akun Anda.
              </div>
            </div>

            {/* Segmented Control Jenis Aksi */}
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Jenis Penyesuaian
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                {(
                  [
                    {
                      value: "TAMBAH",
                      label: "Tambah Saldo (+)",
                      icon: TrendingUp,
                      activeClass:
                        "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 border-slate-200/80 dark:border-slate-700 shadow-2xs",
                    },
                    {
                      value: "KURANG",
                      label: "Kurangi Saldo (-)",
                      icon: TrendingDown,
                      activeClass:
                        "bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 border-slate-200/80 dark:border-slate-700 shadow-2xs",
                    },
                  ] as const
                ).map(({ value, label, icon: Icon, activeClass }) => {
                  const isSelected = form.jenis_aksi === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={mutation.isPending}
                      onClick={() => handleJenisChange(value)}
                      className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-[12px] font-semibold transition-all ${
                        isSelected
                          ? activeClass
                          : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Input Nominal */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="nominal-saldo"
                  className="text-[12px] font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nominal Penyesuaian <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  Maks. {formatRupiah(MAX_NOMINAL)}
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[13px] font-medium select-none">
                  Rp
                </span>
                <input
                  id="nominal-saldo"
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  required
                  disabled={mutation.isPending}
                  placeholder="0"
                  value={form.nominal}
                  onChange={(e) => handleNominalChange(e.target.value)}
                  className={`w-full pl-9 pr-3.5 py-2.5 border rounded-lg text-[15px] font-bold tabular-nums bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 transition disabled:opacity-60 ${
                    isMinus
                      ? "border-red-400 dark:border-red-800 focus:ring-red-500/20 focus:border-red-500"
                      : "border-slate-200 dark:border-slate-700 focus:ring-sky-500/20 focus:border-sky-500"
                  }`}
                />
              </div>

              {/* Preset Nominal Cepat */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {QUICK_AMOUNTS.map((amt) => {
                  const exceedsBalance = !isTambah && amt > saldoSaatIni;
                  return (
                    <button
                      key={amt}
                      type="button"
                      disabled={mutation.isPending || exceedsBalance}
                      onClick={() => handleNominalChange(amt)}
                      className="rounded-md border border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums transition disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      {isTambah ? "+" : "-"}
                      {new Intl.NumberFormat("id-ID").format(amt)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alert Nominal Tinggi (>= 1 Juta) */}
            {isHighValue && !isMinus && (
              <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-3">
                <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
                <p className="text-[11px] text-sky-800 dark:text-sky-300 leading-relaxed">
                  <span className="font-semibold">
                    Nominal Penyesuaian Besar ({formatRupiah(nominalAngka)}):
                  </span>{" "}
                  Pastikan dokumen pendukung atau bukti transaksi sudah
                  diverifikasi sebelum menyimpan.
                </p>
              </div>
            )}

            {/* Simulasi Perubahan Saldo */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-slate-400" />
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Simulasi Perubahan Neraca
                </p>
              </div>
              <div className="px-3.5 py-3 space-y-2 text-[12px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">
                    Saldo saat ini
                  </span>
                  <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                    {formatRupiah(saldoSaatIni)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">
                    {isTambah ? "Penambahan dana" : "Pemotongan dana"}
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      isTambah
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {isTambah ? "+" : "-"} {formatRupiah(nominalAngka)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    Saldo akhir tercatat
                  </span>
                  <span
                    className={`text-[14px] font-bold tabular-nums ${
                      isMinus
                        ? "text-red-600 dark:text-red-400"
                        : "text-sky-600 dark:text-sky-400"
                    }`}
                  >
                    {formatRupiah(saldoSetelah)}
                  </span>
                </div>
              </div>
            </div>

            {/* Peringatan Saldo Minus */}
            {isMinus && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200/80 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                <div className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">
                  <span className="font-semibold">Transaksi Ditolak:</span>{" "}
                  Nominal pengurangan melebihi saldo aktif nasabah. Saldo akhir
                  tidak diperbolehkan bernilai minus.
                </div>
              </div>
            )}

            {/* Input Alasan Ketat + Preset */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="alasan-saldo"
                  className="text-[12px] font-semibold text-slate-700 dark:text-slate-300"
                >
                  Alasan Audit Penyesuaian{" "}
                  <span className="text-red-500">*</span>
                </label>
                <span
                  className={`text-[11px] font-medium tabular-nums ${
                    isAlasanValid
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400"
                  }`}
                >
                  {alasanTrimmed.length}/250 (Min. {MIN_ALASAN_LENGTH})
                </span>
              </div>

              {/* Template Alasan Cepat */}
              <div className="flex flex-wrap gap-1.5">
                {ALASAN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={mutation.isPending}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, alasan: preset }))
                    }
                    className="rounded-md border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1 text-[10px] font-medium text-slate-600 dark:text-slate-300 transition text-left"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <textarea
                id="alasan-saldo"
                required
                rows={3}
                minLength={MIN_ALASAN_LENGTH}
                maxLength={250}
                disabled={mutation.isPending}
                value={form.alasan}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, alasan: e.target.value }))
                }
                placeholder="Jelaskan secara spesifik dasar koreksi saldo (contoh: Koreksi salah input berat plastik PET pada transaksi #TRX-102)..."
                className={`w-full px-3 py-2.5 border rounded-lg text-[12px] bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 resize-none transition disabled:opacity-60 ${
                  form.alasan.length > 0 && !isAlasanValid
                    ? "border-amber-400 dark:border-amber-700 focus:ring-amber-500/20 focus:border-amber-500"
                    : isAlasanValid
                      ? "border-emerald-500/70 dark:border-emerald-800 focus:ring-emerald-500/20 focus:border-emerald-500"
                      : "border-slate-200 dark:border-slate-700 focus:ring-sky-500/20 focus:border-sky-500"
                }`}
              />

              {/* Indikator Status Validasi Alasan */}
              <div className="min-h-[16px]">
                {isAlasanValid ? (
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    Alasan memenuhi standar pencatatan audit
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {sisaKarakterAlasan > 0
                      ? `Butuh ${sisaKarakterAlasan} karakter lagi agar keterangan audit valid.`
                      : ""}
                  </p>
                )}
              </div>
            </div>

            {/* Strict Confirmation Checkbox */}
            <label
              className={`flex items-start gap-2.5 p-3 rounded-xl border transition cursor-pointer select-none ${
                isConfirmed
                  ? "border-sky-300 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30"
                  : "border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100/60 dark:hover:bg-slate-800/70"
              }`}
            >
              <input
                type="checkbox"
                checked={isConfirmed}
                disabled={
                  mutation.isPending ||
                  nominalAngka <= 0 ||
                  isMinus ||
                  !isAlasanValid
                }
                onChange={(e) => setIsConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:opacity-40"
              />
              <span className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                Saya menyatakan nominal{" "}
                <strong className="tabular-nums text-slate-900 dark:text-white">
                  {formatRupiah(nominalAngka)}
                </strong>{" "}
                ({isTambah ? "Penambahan" : "Pengurangan"}) dan alasan di atas
                sudah benar serta siap dipertanggungjawabkan dalam audit.
              </span>
            </label>
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 px-5 py-3.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={mutation.isPending}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition disabled:opacity-40"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={!isFormReady}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-4 py-2 text-[12px] font-medium text-white shadow-2xs transition disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:border-slate-200 dark:disabled:border-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed ${
                isTambah
                  ? "border-emerald-600 bg-emerald-600 hover:bg-emerald-700"
                  : "border-red-600 bg-red-600 hover:bg-red-700"
              }`}
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menyimpan Audit...
                </>
              ) : (
                <>
                  <FileCheck2 className="w-3.5 h-3.5" />
                  {isTambah
                    ? "Konfirmasi Penambahan"
                    : "Konfirmasi Pengurangan"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
