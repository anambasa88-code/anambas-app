"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X, UserPen, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function EditNasabahModal({
  isOpen,
  onClose,
  nasabah,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    nama_lengkap: "",
    alamat: "",
    desa: "",
    nik: "",
    jenis_kelamin: "",
  });

  useEffect(() => {
    if (nasabah && isOpen) {
      setFormData({
        nama_lengkap: nasabah.nama_lengkap || "",
        alamat: nasabah.alamat || "",
        desa: nasabah.desa || "",
        nik: nasabah.nik || "",
        jenis_kelamin:
          nasabah.jenis_kelamin === "LAKI_LAKI" || nasabah.jenis_kelamin === "L"
            ? "L"
            : nasabah.jenis_kelamin === "PEREMPUAN" || nasabah.jenis_kelamin === "P"
            ? "P"
            : "",
      });
    }
  }, [nasabah, isOpen]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !mutation.isPending) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
      const res = await fetch(`/api/users/nasabah/${nasabah.id_user}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          localStorage.clear();
          window.location.href = "/auth/login";
          throw new Error("Sesi berakhir, silakan login ulang.");
        }
        throw new Error(json.error || json.message || "Gagal memperbarui data nasabah");
      }
      return json;
    },
    onSuccess: () => {
      toast.success("Data nasabah berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["daftar-nasabah"] });
      queryClient.invalidateQueries({ queryKey: ["nasabah-list"] });
      queryClient.invalidateQueries({ queryKey: ["petugas-dashboard"] });
      onSuccess?.();
      onClose();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  if (!isOpen || !nasabah) return null;

  const isNikInvalid =
    formData.nik.length > 0 &&
    (!/^\d+$/.test(formData.nik) || formData.nik.length !== 16);
  const isNikValid = formData.nik.length === 16;
  const isFormValid = formData.nama_lengkap.trim() !== "" && !isNikInvalid;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.nama_lengkap.trim()) {
      toast.error("Nama lengkap wajib diisi");
      return;
    }
    if (isNikInvalid) {
      toast.error("NIK harus 16 digit angka atau dikosongkan");
      return;
    }
    mutation.mutate({
      ...formData,
      nama_lengkap: formData.nama_lengkap.trim(),
      desa: formData.desa.trim(),
      alamat: formData.alamat.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-nasabah-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        onClick={() => !mutation.isPending && onClose()}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header Bersih */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <UserPen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="edit-nasabah-title"
                className="text-[14px] font-bold text-slate-900 dark:text-white leading-tight truncate"
              >
                Edit Data Nasabah
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Perbarui informasi identitas dan alamat nasabah
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            aria-label="Tutup modal"
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-5 space-y-3.5 max-h-[72vh] overflow-y-auto">
            {/* Nama Lengkap */}
            <div className="space-y-1">
              <label className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                Nama Lengkap <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.nama_lengkap}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, nama_lengkap: e.target.value }))
                }
                placeholder="Masukkan nama lengkap sesuai KTP"
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
              />
            </div>

            {/* NIK */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  NIK{" "}
                  <span className="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <span
                  className={`text-[10.5px] tabular-nums font-medium ${
                    isNikInvalid
                      ? "text-rose-500"
                      : isNikValid
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400"
                  }`}
                >
                  {formData.nik.length}/16 digit
                </span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  maxLength={16}
                  inputMode="numeric"
                  value={formData.nik}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      nik: e.target.value.replace(/\D/g, ""),
                    }))
                  }
                  placeholder="Contoh: 2105xxxxxxxxxxxx"
                  className={`w-full h-9 px-3 pr-9 rounded-lg bg-white dark:bg-slate-950 border text-[13px] font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                    isNikInvalid
                      ? "border-rose-300 dark:border-rose-800 focus:border-rose-500 focus:ring-rose-500/15"
                      : isNikValid
                      ? "border-emerald-300 dark:border-emerald-800 focus:border-emerald-500 focus:ring-emerald-500/15"
                      : "border-slate-200/90 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/15"
                  }`}
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  {isNikValid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                  {isNikInvalid && (
                    <AlertCircle className="w-4 h-4 text-rose-500" />
                  )}
                </div>
              </div>
              {isNikInvalid && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                  NIK harus tepat 16 digit angka atau dikosongkan.
                </p>
              )}
            </div>

            {/* Grid 2 Kolom: Jenis Kelamin & Desa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Segmented Control Jenis Kelamin */}
              <div className="space-y-1">
                <label className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Jenis Kelamin
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 h-9 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
                  {[
                    { value: "L", label: "Laki-laki" },
                    { value: "P", label: "Perempuan" },
                  ].map((opt) => {
                    const active = formData.jenis_kelamin === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setFormData((p) => ({
                            ...p,
                            jenis_kelamin: opt.value,
                          }))
                        }
                        className={`rounded-md text-[12px] transition-all ${
                          active
                            ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 font-semibold shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                            : "text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desa */}
              <div className="space-y-1">
                <label className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Desa / Kelurahan
                </label>
                <input
                  type="text"
                  value={formData.desa}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, desa: e.target.value }))
                  }
                  placeholder="Contoh: Langir"
                  className="w-full h-9 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </div>

            {/* Alamat Lengkap */}
            <div className="space-y-1">
              <label className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                Alamat Lengkap
              </label>
              <textarea
                rows={2}
                value={formData.alamat}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, alamat: e.target.value }))
                }
                placeholder="Nama jalan, nomor rumah, atau RT/RW"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all resize-none"
              />
            </div>
          </div>

          {/* Footer Aksi */}
          <div className="flex items-center justify-end gap-2 px-5 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={mutation.isPending}
              className="px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !isFormValid}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-[12px] font-semibold text-white shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {mutation.isPending && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              <span>
                {mutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}