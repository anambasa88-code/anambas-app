"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X, Save, Loader2, Tag, Info } from "lucide-react";
import type { BarangMaster } from "@/types/transaksi";

const formatRupiah = (num: number | string | null | undefined): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(num) || 0);

export default function HargaLokalModal({
  isOpen,
  onClose,
  barang,
  currentLokal,
}: {
  isOpen: boolean;
  onClose: (updated?: boolean) => void;
  barang: BarangMaster | null;
  currentLokal?: number | string | null;
}) {
  const queryClient = useQueryClient();
  const [harga, setHarga] = useState<string>("");

  useEffect(() => {
    if (barang) {
      const initial =
        currentLokal !== undefined && currentLokal !== null
          ? String(currentLokal)
          : String(barang.harga_pusat ?? "");
      setHarga(initial.replace(/\D/g, "").slice(0, 8));
    }
  }, [barang, currentLokal, isOpen]);

  const saveMutation = useMutation({
    mutationFn: async ({
      barangId,
      hargaLokal,
    }: {
      barangId: number;
      hargaLokal: number;
    }) => {
      const token = localStorage.getItem("bs_token");
      const res = await fetch("/api/users/petugas/harga-lokal", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ barangId, hargaLokal }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan harga lokal");
      }
      return json;
    },
    onSuccess: () => {
      toast.success("Harga lokal unit berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["petugas-harga-lokal"] });
      queryClient.invalidateQueries({ queryKey: ["master-sampah"] });
      onClose(true);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Terjadi kesalahan saat menyimpan harga");
    },
  });

  if (!isOpen || !barang) return null;

  const batasBawah = Number(barang.batas_bawah || 0);
  const batasAtas = Number(barang.batas_atas || 0);
  const hargaPusat = Number(barang.harga_pusat || 0);
  const hargaNum = Number(harga);

  const validationError = (() => {
    if (!harga) return "Nominal harga wajib diisi";
    if (Number.isNaN(hargaNum) || hargaNum <= 0)
      return "Masukkan nominal harga yang valid";
    if (hargaNum < batasBawah)
      return `Harga tidak boleh kurang dari batas bawah (${formatRupiah(batasBawah)})`;
    if (hargaNum > batasAtas)
      return `Harga tidak boleh melebihi batas atas (${formatRupiah(batasAtas)})`;
    return "";
  })();

  const isHargaValid = validationError === "";
  const canSubmit = isHargaValid && !saveMutation.isPending;

  const handleHargaChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    setHarga(digitsOnly.slice(0, 8));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;

    saveMutation.mutate({
      barangId: Number(barang.id_barang),
      hargaLokal: hargaNum,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
        onClick={saveMutation.isPending ? undefined : () => onClose(false)}
      />

      <div className="relative z-10 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight">
                Atur Harga Lokal Unit
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sesuaikan harga beli unit dalam rentang ketentuan pusat.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onClose(false)}
            disabled={saveMutation.isPending}
            aria-label="Tutup modal harga lokal"
            className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Jenis Sampah
                </span>
                <p className="text-[14px] font-bold text-slate-900 dark:text-white truncate mt-0.5">
                  {barang.nama_barang}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
                {barang.kategori_utama}
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => handleHargaChange(String(batasBawah))}
                disabled={saveMutation.isPending}
                title="Gunakan batas bawah"
                className="p-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="block text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  Batas Bawah
                </span>
                <span className="block text-[12px] font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {formatRupiah(batasBawah)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleHargaChange(String(hargaPusat))}
                disabled={saveMutation.isPending}
                title="Gunakan harga sistem"
                className="p-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="block text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                  Harga Sistem
                </span>
                <span className="block text-[12px] font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {formatRupiah(hargaPusat)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleHargaChange(String(batasAtas))}
                disabled={saveMutation.isPending}
                title="Gunakan batas atas"
                className="p-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="block text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Batas Atas
                </span>
                <span className="block text-[12px] font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {formatRupiah(batasAtas)}
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="input-harga-lokal"
                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
              >
                Harga Beli Lokal Unit (Rp / kg)
              </label>
              <input
                id="input-harga-lokal"
                type="text"
                inputMode="numeric"
                maxLength={8}
                required
                value={harga}
                onChange={(e) => handleHargaChange(e.target.value)}
                disabled={saveMutation.isPending}
                aria-invalid={!isHargaValid}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-slate-900 text-[16px] font-bold tabular-nums outline-none transition-all placeholder:text-slate-400 placeholder:font-normal ${
                  !isHargaValid
                    ? "border-rose-400 dark:border-rose-700 text-rose-600 dark:text-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                    : "border-slate-200/80 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                }`}
                placeholder="Masukkan nominal harga..."
                autoFocus
              />
              {!isHargaValid && (
                <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {validationError}
                </p>
              )}
            </div>

            <p className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <Info size={13} className="shrink-0 mt-0.5 text-slate-400" />
              <span>
                Klik salah satu acuan harga di atas untuk mengisi cepat. Harga
                lokal berlaku saat petugas memilih acuan{" "}
                <strong className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Harga Lokal
                </strong>{" "}
                pada transaksi setoran.
              </span>
            </p>
          </div>

          <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 flex gap-3">
            <button
              type="button"
              onClick={() => onClose(false)}
              disabled={saveMutation.isPending}
              className="flex-1 py-2.5 px-4 text-[12px] font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 border border-slate-200/80 dark:border-slate-700 rounded-xl disabled:opacity-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className={`flex-1 py-2.5 px-4 text-[13px] font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors ${
                canSubmit
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 border border-slate-200/80 dark:border-slate-700/80"
              }`}
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Simpan Harga</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
