"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  X,
  Save,
  Loader2,
  Tag,
  Info,
  ArrowDownToLine,
  ArrowUpToLine,
  ShieldCheck,
} from "lucide-react";

const formatRupiah = (num) =>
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
}) {
  const queryClient = useQueryClient();
  const [harga, setHarga] = useState("");

  useEffect(() => {
    if (barang) {
      setHarga(
        currentLokal !== undefined && currentLokal !== null
          ? String(currentLokal)
          : String(barang.harga_pusat ?? "")
      );
    }
  }, [barang, currentLokal, isOpen]);

  const saveMutation = useMutation({
    mutationFn: async ({ barangId, hargaLokal }) => {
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
      toast.success("Harga lokal unit berhasil diperbarui!");
      queryClient.invalidateQueries({ queryKey: ["petugas-harga-lokal"] });
      queryClient.invalidateQueries({ queryKey: ["master-sampah"] });
      onClose(true);
    },
    onError: (err) => {
      toast.error(err.message || "Terjadi kesalahan saat menyimpan harga");
    },
  });

  if (!isOpen || !barang) return null;

  const batasBawah = Number(barang.batas_bawah || 0);
  const batasAtas = Number(barang.batas_atas || 0);
  const hargaPusat = Number(barang.harga_pusat || 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const hargaNum = parseFloat(harga);

    if (isNaN(hargaNum) || hargaNum <= 0) {
      toast.error("Masukkan nominal harga yang valid");
      return;
    }

    if (hargaNum < batasBawah || hargaNum > batasAtas) {
      toast.error(
        `Harga harus berada di rentang ${formatRupiah(batasBawah)} - ${formatRupiah(batasAtas)}`
      );
      return;
    }

    saveMutation.mutate({
      barangId: barang.id_barang,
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
        {/* Header */}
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

        <form onSubmit={handleSubmit}>
          <div className="p-5 space-y-4">
            {/* Info Barang */}
            <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Jenis Sampah
                </span>
                <p className="text-[14px] font-bold text-slate-900 dark:text-white truncate mt-0.5">
                  {barang.nama_barang}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
                {barang.kategori_utama}
              </span>
            </div>

            {/* 3 Kartu Referensi Semantik: Batas Bawah (Amber) -> Pusat (Sky) -> Batas Atas (Indigo) */}
            <div className="grid grid-cols-3 gap-2">
              {/* Batas Bawah: Amber */}
              <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200/80 dark:border-amber-800/60">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                  <ArrowDownToLine size={11} />
                  Batas Bawah
                </span>
                <span className="text-[12px] font-bold text-amber-900 dark:text-amber-200 tabular-nums mt-1 block">
                  {formatRupiah(batasBawah)}
                </span>
              </div>

              {/* Harga Sistem / Pusat: Sky */}
              <div className="p-2.5 bg-sky-50/80 dark:bg-sky-950/35 rounded-xl border border-sky-200/80 dark:border-sky-800/60">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-sky-700 dark:text-sky-400">
                  <ShieldCheck size={11} />
                  Harga Sistem
                </span>
                <span className="text-[12px] font-bold text-sky-900 dark:text-sky-200 tabular-nums mt-1 block">
                  {formatRupiah(hargaPusat)}
                </span>
              </div>

              {/* Batas Atas: Indigo */}
              <div className="p-2.5 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-400">
                  <ArrowUpToLine size={11} />
                  Batas Atas
                </span>
                <span className="text-[12px] font-bold text-indigo-900 dark:text-indigo-200 tabular-nums mt-1 block">
                  {formatRupiah(batasAtas)}
                </span>
              </div>
            </div>

            {/* Input Harga Lokal (Emerald) */}
            <div className="space-y-1.5">
              <label
                htmlFor="input-harga-lokal"
                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
              >
                Harga Beli Lokal Unit (Rp / kg)
              </label>
              <input
                id="input-harga-lokal"
                type="number"
                required
                min={batasBawah}
                max={batasAtas}
                step="1"
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                disabled={saveMutation.isPending}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800 bg-white dark:bg-slate-900 text-[16px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all placeholder:text-slate-400 placeholder:font-normal"
                placeholder="Masukkan nominal harga..."
                autoFocus
              />

              {/* Tombol Preset Cepat Berwarna Semantik */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setHarga(String(batasBawah))}
                  className="py-1 px-2 rounded-md text-[10px] font-semibold tabular-nums border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors"
                >
                  Min {formatRupiah(batasBawah)}
                </button>
                <button
                  type="button"
                  onClick={() => setHarga(String(hargaPusat))}
                  className="py-1 px-2 rounded-md text-[10px] font-semibold tabular-nums border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/60 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 hover:bg-sky-100/70 dark:hover:bg-sky-900/40 transition-colors"
                >
                  Sistem {formatRupiah(hargaPusat)}
                </button>
                <button
                  type="button"
                  onClick={() => setHarga(String(batasAtas))}
                  className="py-1 px-2 rounded-md text-[10px] font-semibold tabular-nums border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 transition-colors"
                >
                  Maks {formatRupiah(batasAtas)}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              <Info size={13} className="shrink-0 mt-0.5 text-slate-400" />
              <span>
                Harga lokal hanya berlaku saat petugas memilih acuan{" "}
                <strong className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Harga Lokal
                </strong>{" "}
                pada transaksi setoran.
              </span>
            </div>
          </div>

          {/* Footer Actions */}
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
              disabled={saveMutation.isPending}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/60 disabled:cursor-not-allowed text-white text-[13px] font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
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