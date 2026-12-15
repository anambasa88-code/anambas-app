"use client";

import { useState, useEffect, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  X,
  Save,
  Loader2,
  PackagePlus,
  Pencil,
  Info,
  Lock,
  AlertCircle,
  WifiOff,
} from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import type {
  KategoriSampah,
  MasterSampahErrorField,
  MasterSampahFormErrors,
  MasterSampahFormState,
  MasterSampahModalProps,
} from "@/types/admin-master-sampah";

const CATEGORIES: { value: KategoriSampah; label: string }[] = [
  { value: "PLASTIK", label: "Plastik" },
  { value: "LOGAM", label: "Logam" },
  { value: "KERTAS", label: "Kertas" },
  { value: "LAINNYA", label: "Lainnya" },
  { value: "CAMPURAN", label: "Campuran" },
];

const INITIAL_FORM: MasterSampahFormState = {
  nama_barang: "",
  kategori_utama: "PLASTIK",
  keterangan_pusat: "",
  harga_pusat: "",
  batas_bawah: "",
  batas_atas: "",
};

const formatIdNumber = (num: number | string) => {
  const n = Number(num);
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(n);
};

export default function MasterSampahModal({
  isOpen,
  onClose,
  editData = null,
  defaultKategori = "PLASTIK",
}: MasterSampahModalProps) {
  const { isOnline, canMutateOnline } = useNetwork();
  const onlineReady = canMutateOnline ?? isOnline;

  const [errors, setErrors] = useState<MasterSampahFormErrors>({});
  const [formData, setFormData] = useState<MasterSampahFormState>({
    ...INITIAL_FORM,
    kategori_utama: defaultKategori,
  });

  useEffect(() => {
    setErrors({});
    if (editData) {
      setFormData({
        nama_barang: editData.nama_barang || "",
        kategori_utama: editData.kategori_utama || defaultKategori,
        keterangan_pusat: editData.keterangan_pusat || "",
        harga_pusat: editData.harga_pusat?.toString() ?? "",
        batas_bawah: editData.batas_bawah?.toString() ?? "",
        batas_atas: editData.batas_atas?.toString() ?? "",
      });
    } else {
      setFormData({
        ...INITIAL_FORM,
        kategori_utama: defaultKategori,
      });
    }
  }, [editData, defaultKategori, isOpen]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!onlineReady) {
        throw new Error(
          "Koneksi offline. Perubahan master sampah memerlukan koneksi server."
        );
      }

      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
      if (!token) {
        throw new Error("Token tidak ditemukan, silakan login ulang");
      }

      const url = editData
        ? `/api/master-data/master-sampah/${editData.id_barang}`
        : "/api/master-data/master-sampah";
      const method = editData ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nama_barang: formData.nama_barang.trim(),
          kategori_utama: formData.kategori_utama,
          keterangan_pusat: formData.keterangan_pusat.trim(),
          harga_pusat: parseFloat(formData.harga_pusat),
          batas_bawah: parseFloat(formData.batas_bawah),
          batas_atas: parseFloat(formData.batas_atas),
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          json?.error || json?.message || "Gagal menyimpan data"
        );
      }
    },
    onSuccess: () => {
      toast.success(
        editData
          ? "Master sampah berhasil diperbarui"
          : "Master sampah berhasil ditambahkan"
      );
      onClose(true);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Terjadi kesalahan saat menyimpan data");
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saveMutation.isPending) {
        onClose(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, saveMutation.isPending, onClose]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    const fieldName = name as keyof MasterSampahFormState;

    setFormData((prev) => ({
      ...prev,
      [fieldName]:
        fieldName === "kategori_utama" ? (value as KategoriSampah) : value,
    }));

    if (errors[fieldName as MasterSampahErrorField] || errors.harga_range) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName as MasterSampahErrorField];
        delete next.harga_range;
        return next;
      });
    }
  };

  const pricePreview = useMemo(() => {
    const bawah = parseFloat(formData.batas_bawah);
    const pusat = parseFloat(formData.harga_pusat);
    const atas = parseFloat(formData.batas_atas);

    const hasValidBounds =
      Number.isFinite(bawah) &&
      Number.isFinite(atas) &&
      bawah > 0 &&
      atas > bawah;

    if (!hasValidBounds || !Number.isFinite(pusat)) {
      return {
        valid: false as const,
        percent: 50,
        inRange: false,
      };
    }

    const rawPercent = ((pusat - bawah) / (atas - bawah)) * 100;
    const clampedPercent = Math.max(0, Math.min(100, rawPercent));
    const inRange = pusat >= bawah && pusat <= atas;

    return {
      valid: true as const,
      percent: clampedPercent,
      inRange,
      bawah,
      pusat,
      atas,
    };
  }, [formData.batas_bawah, formData.harga_pusat, formData.batas_atas]);

  const validateForm = (): boolean => {
    const nextErrors: MasterSampahFormErrors = {};
    const hPusat = parseFloat(formData.harga_pusat);
    const bBawah = parseFloat(formData.batas_bawah);
    const bAtas = parseFloat(formData.batas_atas);

    if (!formData.nama_barang.trim()) {
      nextErrors.nama_barang = "Nama barang wajib diisi.";
    }

    if (!formData.kategori_utama) {
      nextErrors.kategori_utama = "Kategori utama wajib dipilih.";
    } else if (editData && formData.kategori_utama !== editData.kategori_utama) {
      nextErrors.kategori_utama =
        "Kategori utama tidak dapat diubah saat mengedit.";
    }

    if (formData.harga_pusat === "" || !Number.isFinite(hPusat) || hPusat <= 0) {
      nextErrors.harga_pusat = "Harus lebih dari 0.";
    }
    if (formData.batas_bawah === "" || !Number.isFinite(bBawah) || bBawah <= 0) {
      nextErrors.batas_bawah = "Harus lebih dari 0.";
    }
    if (formData.batas_atas === "" || !Number.isFinite(bAtas) || bAtas <= 0) {
      nextErrors.batas_atas = "Harus lebih dari 0.";
    }

    if (
      !nextErrors.batas_bawah &&
      !nextErrors.batas_atas &&
      !nextErrors.harga_pusat
    ) {
      if (bBawah === bAtas) {
        nextErrors.harga_range =
          "Batas bawah dan batas atas tidak boleh bernilai sama.";
      } else if (bBawah > bAtas) {
        nextErrors.harga_range =
          "Batas bawah tidak boleh melebihi batas atas.";
      } else if (hPusat < bBawah || hPusat > bAtas) {
        nextErrors.harga_range = `Harga pusat harus berada di rentang Rp${formatIdNumber(
          bBawah
        )} - Rp${formatIdNumber(bAtas)}.`;
      }
    }

    setErrors(nextErrors);

    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      toast.error(firstError);
      return false;
    }
    return true;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saveMutation.isPending || !onlineReady) return;
    if (!validateForm()) return;
    saveMutation.mutate();
  };

  if (!isOpen) return null;

  const isEditing = Boolean(editData);
  const isSubmitting = saveMutation.isPending;
  const selectedCategoryLabel =
    CATEGORIES.find((c) => c.value === formData.kategori_utama)?.label ||
    formData.kategori_utama;

  const inputBaseClass =
    "w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed";

  const getFieldBorder = (hasError: boolean) =>
    hasError
      ? "border-rose-400 dark:border-rose-500/80 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="master-sampah-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0"
        onClick={() => !isSubmitting && onClose(false)}
      />

      {/* Modal Container */}
      <div className="relative z-10 w-full sm:max-w-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-center shrink-0">
              {isEditing ? (
                <Pencil className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <PackagePlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="master-sampah-modal-title"
                className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight truncate"
              >
                {isEditing ? "Edit Master Sampah" : "Tambah Master Sampah"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {isEditing && editData ? (
                  <>
                    ID Referensi:{" "}
                    <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {editData.id_barang}
                    </span>
                  </>
                ) : (
                  "Atur detail barang dan batas harga acuan setoran"
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onClose(false)}
            disabled={isSubmitting}
            aria-label="Tutup modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="master-sampah-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5"
        >
          {!onlineReady && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-xs">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                Sedang offline. Perubahan katalog dan harga pusat dikunci
                sementara.
              </span>
            </div>
          )}

          {/* Section 1: Informasi Dasar */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              {/* Nama Barang */}
              <div className="sm:col-span-7 space-y-1.5">
                <label
                  htmlFor="nama_barang"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Nama Barang <span className="text-rose-500">*</span>
                </label>
                <input
                  id="nama_barang"
                  type="text"
                  name="nama_barang"
                  value={formData.nama_barang}
                  onChange={handleChange}
                  placeholder="Contoh: Botol Plastik PET Bersih"
                  maxLength={100}
                  disabled={isSubmitting}
                  className={`${inputBaseClass} ${getFieldBorder(
                    Boolean(errors.nama_barang)
                  )}`}
                />
                {errors.nama_barang && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.nama_barang}
                  </p>
                )}
              </div>

              {/* Kategori Utama */}
              <div className="sm:col-span-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="kategori_utama"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                  >
                    Kategori <span className="text-rose-500">*</span>
                  </label>
                  {isEditing && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      <Lock className="w-3 h-3" />
                      Terkunci
                    </span>
                  )}
                </div>

                {isEditing ? (
                  <div className="h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center justify-between">
                    <span>{selectedCategoryLabel}</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {formData.kategori_utama}
                    </span>
                  </div>
                ) : (
                  <select
                    id="kategori_utama"
                    name="kategori_utama"
                    value={formData.kategori_utama}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={`${inputBaseClass} ${getFieldBorder(
                      Boolean(errors.kategori_utama)
                    )}`}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                )}
                {errors.kategori_utama && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.kategori_utama}
                  </p>
                )}
              </div>
            </div>

            {/* Keterangan */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="keterangan_pusat"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Keterangan Pusat
                </label>
                <span className="text-[11px] text-slate-400">Opsional</span>
              </div>
              <textarea
                id="keterangan_pusat"
                name="keterangan_pusat"
                value={formData.keterangan_pusat}
                onChange={handleChange}
                placeholder="Catatan kondisi barang, standar sortasi, atau ketentuan pusat..."
                rows={2}
                disabled={isSubmitting}
                className={`${inputBaseClass} ${getFieldBorder(
                  false
                )} resize-none leading-relaxed`}
              />
            </div>
          </div>

          <hr className="border-slate-200/70 dark:border-slate-800" />

          {/* Section 2: Konfigurasi Harga & Batas Validasi */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Konfigurasi Harga (Per Satuan)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Harga pusat wajib berada di antara batas bawah dan batas atas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Batas Bawah */}
              <div className="space-y-1.5">
                <label
                  htmlFor="batas_bawah"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Batas Bawah (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="batas_bawah"
                  type="number"
                  name="batas_bawah"
                  value={formData.batas_bawah}
                  onChange={handleChange}
                  placeholder="4000"
                  min="0"
                  step="any"
                  disabled={isSubmitting}
                  className={`${inputBaseClass} tabular-nums ${getFieldBorder(
                    Boolean(errors.batas_bawah || errors.harga_range)
                  )}`}
                />
                {errors.batas_bawah && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.batas_bawah}
                  </p>
                )}
              </div>

              {/* Harga Pusat */}
              <div className="space-y-1.5">
                <label
                  htmlFor="harga_pusat"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Harga Pusat (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="harga_pusat"
                  type="number"
                  name="harga_pusat"
                  value={formData.harga_pusat}
                  onChange={handleChange}
                  placeholder="5000"
                  min="0"
                  step="any"
                  disabled={isSubmitting}
                  className={`${inputBaseClass} tabular-nums font-medium ${getFieldBorder(
                    Boolean(errors.harga_pusat || errors.harga_range)
                  )}`}
                />
                {errors.harga_pusat && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.harga_pusat}
                  </p>
                )}
              </div>

              {/* Batas Atas */}
              <div className="space-y-1.5">
                <label
                  htmlFor="batas_atas"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Batas Atas (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="batas_atas"
                  type="number"
                  name="batas_atas"
                  value={formData.batas_atas}
                  onChange={handleChange}
                  placeholder="6000"
                  min="0"
                  step="any"
                  disabled={isSubmitting}
                  className={`${inputBaseClass} tabular-nums ${getFieldBorder(
                    Boolean(errors.batas_atas || errors.harga_range)
                  )}`}
                />
                {errors.batas_atas && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.batas_atas}
                  </p>
                )}
              </div>
            </div>

            {errors.harga_range && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errors.harga_range}</span>
              </div>
            )}

            {/* Live Range Visual Indicator */}
            {pricePreview.valid && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Posisi Harga Pusat
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      pricePreview.inRange
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    Rp{formatIdNumber(pricePreview.pusat)}
                    {!pricePreview.inRange && " (Di luar rentang)"}
                  </span>
                </div>

                <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-visible">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      pricePreview.inRange
                        ? "bg-emerald-500/40"
                        : "bg-rose-500/40"
                    }`}
                    style={{ width: `${pricePreview.percent}%` }}
                  />
                  <div
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 shadow transition-all duration-200 ${
                      pricePreview.inRange ? "bg-emerald-600" : "bg-rose-600"
                    }`}
                    style={{ left: `${pricePreview.percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>Min: Rp{formatIdNumber(pricePreview.bawah)}</span>
                  <span>Max: Rp{formatIdNumber(pricePreview.atas)}</span>
                </div>
              </div>
            )}

            {/* Helper Info */}
            <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Batas bawah dan batas atas dipakai sebagai pagar validasi saat
                transaksi setoran agar harga transaksi tetap terkendali.
              </p>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={() => onClose(false)}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="master-sampah-form"
            disabled={isSubmitting || !onlineReady}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-sm font-medium shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 active:scale-[0.99]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isEditing ? "Simpan Perubahan" : "Simpan Data"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
