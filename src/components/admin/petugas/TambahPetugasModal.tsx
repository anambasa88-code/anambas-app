"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { X, User, CreditCard, Users, Building2, WifiOff } from "lucide-react";
import { useNetwork } from "@/context/NetworkContext";
import type {
  JenisKelamin,
  PetugasFormState,
  TambahPetugasModalProps,
  UnitOptionItem,
} from "@/types/admin-daftar-petugas";

async function fetchUnitOptions({
  signal,
}: {
  signal?: AbortSignal;
}): Promise<UnitOptionItem[]> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("bs_token") : null;
  if (!token) throw new Error("Token tidak ditemukan");

  const res = await fetch("/api/users/admin/unit-bank-sampah", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    throw new Error("Gagal memuat daftar unit");
  }

  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : [];
}

export default function TambahPetugasModal({
  isOpen,
  onClose,
  editData = null,
}: TambahPetugasModalProps) {
  const { isOnline, canMutateOnline } = useNetwork();
  const onlineReady = canMutateOnline ?? isOnline;

  const [form, setForm] = useState<PetugasFormState>({
    nama_lengkap: "",
    jenis_kelamin: "LAKI_LAKI",
    unit_id: "",
    nik: "",
  });
  const [selectedUnitName, setSelectedUnitName] = useState<string>("");
  const modalRef = useRef<HTMLDivElement | null>(null);

  const { data: units = [] } = useQuery<UnitOptionItem[]>({
    queryKey: ["admin-units"],
    queryFn: fetchUnitOptions,
    enabled: isOpen && !editData,
    networkMode: "offlineFirst",
    staleTime: 5 * 60 * 1000,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!isOpen) return;

    if (editData) {
      setForm({
        nama_lengkap: editData.nama_lengkap || "",
        jenis_kelamin: editData.jenis_kelamin || "LAKI_LAKI",
        unit_id: editData.bank_sampah_id?.toString() || "",
        nik: editData.nik || "",
      });
      setSelectedUnitName(
        editData.unit?.nama_unit || editData.nama_unit || "Tidak ada unit"
      );
    } else {
      setForm({
        nama_lengkap: "",
        jenis_kelamin: "LAKI_LAKI",
        unit_id: "",
        nik: "",
      });
      setSelectedUnitName("");
    }
  }, [isOpen, editData]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!onlineReady) {
        throw new Error(
          "Koneksi offline. Simpan atau edit petugas memerlukan akses server."
        );
      }

      const token = localStorage.getItem("bs_token");
      if (!token) {
        throw new Error("Token tidak ditemukan, silakan login ulang");
      }

      const method = editData ? "PUT" : "POST";
      const url = editData
        ? `/api/users/petugas/${editData.id_user}`
        : "/api/users/petugas";
      const payload = editData
        ? {
            nama_lengkap: form.nama_lengkap.trim(),
            jenis_kelamin: form.jenis_kelamin,
            nik: form.nik.trim(),
          }
        : {
            ...form,
            nama_lengkap: form.nama_lengkap.trim(),
            nik: form.nik.trim(),
          };

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData?.error || errData?.message || "Gagal menyimpan data"
        );
      }
    },
    onSuccess: () => {
      toast.success(
        editData ? "Petugas berhasil diupdate" : "Petugas berhasil ditambahkan"
      );
      onClose(true);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Terjadi kesalahan");
    },
  });

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (saveMutation.isPending) return;
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose(false);
      }
    };
    if (isOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose, saveMutation.isPending]);

  // ESC key to close
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (saveMutation.isPending) return;
      if (e.key === "Escape") onClose(false);
    };
    if (isOpen) window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose, saveMutation.isPending]);

  const validateNIK = (nik: string) => {
    if (!nik || nik.trim() === "") return true;
    if (!/^\d+$/.test(nik)) return false;
    return nik.length === 16;
  };

  const isFormValid = () => {
    if (!form.nama_lengkap.trim()) return false;
    if (!editData && !form.unit_id) return false;
    if (!validateNIK(form.nik)) return false;
    return true;
  };

  const handleNikChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "");
    setForm((prev) => ({ ...prev, nik: value }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid() || saveMutation.isPending || !onlineReady) return;
    saveMutation.mutate();
  };

  if (!isOpen) return null;

  const safeUnits = Array.isArray(units) ? units : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
        onClick={() => !saveMutation.isPending && onClose(false)}
      />

      <div
        ref={modalRef}
        className="relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 w-full max-w-md rounded-xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-950/60 rounded-lg flex items-center justify-center">
              <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                {editData ? "Edit Petugas" : "Tambah Petugas Baru"}
              </p>
              <p className="text-[11px] text-slate-400">
                {editData ? "Ubah data petugas" : "Isi data petugas baru"}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => onClose(false)}
            className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 max-h-[75vh] overflow-y-auto"
        >
          {!onlineReady && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[11.5px]">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Sedang offline. Perubahan akun petugas dikunci sementara.</span>
            </div>
          )}

          {/* Nama Lengkap */}
          <div>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              <User className="w-3.5 h-3.5" />
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.nama_lengkap}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, nama_lengkap: e.target.value }))
              }
              className="w-full px-3 py-2 text-[13px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              placeholder="Masukkan nama lengkap"
              required
            />
          </div>

          {/* Jenis Kelamin */}
          <div>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              <Users className="w-3.5 h-3.5" />
              Jenis Kelamin
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["LAKI_LAKI", "PEREMPUAN"] as JenisKelamin[]).map((jk) => (
                <label key={jk} className="relative">
                  <input
                    type="radio"
                    name="jenis_kelamin"
                    value={jk}
                    checked={form.jenis_kelamin === jk}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        jenis_kelamin: e.target.value as JenisKelamin,
                      }))
                    }
                    className="peer sr-only"
                  />
                  <div className="px-3 py-2 text-[12px] font-medium border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer transition-all peer-checked:border-emerald-500 peer-checked:bg-emerald-50 dark:peer-checked:bg-emerald-950/40 peer-checked:text-emerald-700 dark:peer-checked:text-emerald-400 text-center">
                    {jk === "LAKI_LAKI" ? "Laki-laki" : "Perempuan"}
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Unit Bank Sampah */}
          <div>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              <Building2 className="w-3.5 h-3.5" />
              Unit Bank Sampah <span className="text-red-500">*</span>
            </label>
            {editData ? (
              <input
                type="text"
                value={selectedUnitName}
                disabled
                readOnly
                className="w-full px-3 py-2 text-[13px] bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 dark:text-slate-400 cursor-not-allowed"
              />
            ) : (
              <select
                value={form.unit_id}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, unit_id: e.target.value }))
                }
                className="w-full px-3 py-2 text-[13px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                required
              >
                <option value="">Pilih Unit</option>
                {safeUnits.map((u) => {
                  const unitVal = u.id_unit ?? u.id ?? "";
                  return (
                    <option key={String(unitVal)} value={String(unitVal)}>
                      {u.nama_unit}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* NIK */}
          <div>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
              <CreditCard className="w-3.5 h-3.5" />
              NIK (Opsional)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={form.nik}
              onChange={handleNikChange}
              maxLength={16}
              placeholder="Masukkan 16 digit NIK"
              className={`w-full px-3 py-2 text-[13px] tabular-nums bg-white dark:bg-slate-800 border rounded-lg focus:outline-none focus:ring-2 transition-all ${
                form.nik && !validateNIK(form.nik)
                  ? "border-red-300 focus:ring-red-500/20 focus:border-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-emerald-500/20 focus:border-emerald-500"
              }`}
            />
            {form.nik && !validateNIK(form.nik) && (
              <p className="text-[11px] text-red-500 mt-1">
                NIK harus tepat 16 digit
              </p>
            )}
            {form.nik && form.nik.length > 0 && validateNIK(form.nik) && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                NIK valid
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => onClose(false)}
              disabled={saveMutation.isPending}
              className="flex-1 px-4 py-2 text-[12px] font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending || !isFormValid() || !onlineReady}
              className={`flex-1 px-4 py-2 text-[12px] font-medium text-white rounded-lg transition-colors ${
                isFormValid() && onlineReady
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-slate-400 dark:bg-slate-700 cursor-not-allowed"
              } disabled:opacity-60`}
            >
              {saveMutation.isPending
                ? "Menyimpan..."
                : editData
                ? "Update"
                : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
