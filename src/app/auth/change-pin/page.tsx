"use client";

import { useState, useEffect, Suspense } from "react";
import {
  Lock,
  Eye,
  EyeOff,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  WifiOff,
  AlertTriangle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useNetwork } from "@/context/NetworkContext";
import type { UserRole } from "@/types/auth";

function getDashboardHome(role: string | null): string {
  if (role === "ADMIN") return "/dashboard/admin/dashboard";
  if (role === "PETUGAS") return "/dashboard/petugas/dashboard";
  return "/dashboard/nasabah/dashboard";
}

function ChangePinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isForced = searchParams.get("forced") === "true";

  const {
    canMutateOnline,
    isOffline,
    isDegraded,
    reportNetworkSuccess,
    reportNetworkFailure,
  } = useNetwork();

  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showOldPin, setShowOldPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Kunci navigasi kembali saat mode forced PIN aktif
  useEffect(() => {
    if (!isForced) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
    };

    window.history.pushState(null, "", window.location.href);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isForced]);

  const handlePinChange = (
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value.replace(/\D/g, "").slice(0, 6));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!canMutateOnline) {
      toast.error(
        isOffline
          ? "Perangkat sedang offline. Hubungkan internet untuk mengganti PIN."
          : "Koneksi internet tidak stabil. Periksa jaringan Anda sebelum melanjutkan."
      );
      return;
    }

    if (oldPin.length !== 6 || newPin.length !== 6 || confirmPin.length !== 6) {
      toast.error("Semua PIN harus terdiri dari 6 digit angka");
      return;
    }

    if (newPin === oldPin) {
      toast.error("PIN baru tidak boleh sama dengan PIN lama");
      return;
    }

    if (newPin !== confirmPin) {
      toast.error("PIN baru dan konfirmasi PIN tidak cocok");
      return;
    }

    const token = localStorage.getItem("bs_token");
    if (!token) {
      toast.error("Sesi tidak valid, silakan login kembali");
      router.push("/auth/login");
      return;
    }

    setIsSubmitting(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15_000);

    try {
      const res = await fetch("/api/auth/change-pin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          old_pin: oldPin,
          new_pin: newPin,
        }),
        signal: controller.signal,
      });

      const data = (await res.json()) as { message?: string };

      if (res.status === 401) {
        toast.error("Sesi berakhir, silakan login kembali");
        router.push("/auth/login");
        return;
      }

      if (!res.ok) {
        toast.error(data?.message || "Gagal mengganti PIN");
        return;
      }

      reportNetworkSuccess();
      setSuccess(true);
      toast.success(data?.message || "PIN berhasil diperbarui");

      const role = localStorage.getItem("bs_role") as UserRole | null;
      setTimeout(() => {
        router.push(getDashboardHome(role));
      }, 1500);
    } catch (err) {
      reportNetworkFailure();
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.error("Waktu koneksi habis. Periksa kestabilan jaringan Anda.");
      } else {
        toast.error("Terjadi kesalahan koneksi server");
      }
    } finally {
      clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center shadow-2xs">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 mb-4">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
            PIN Berhasil Diperbarui
          </h2>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
            Mengalihkan ke halaman dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 mb-3">
            <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
            {isForced ? "Ganti PIN Wajib" : "Ganti PIN Keamanan"}
          </h1>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isForced
              ? "Ganti PIN bawaan Anda sebelum mengakses sistem."
              : "Perbarui PIN 6 digit untuk menjaga keamanan transaksi."}
          </p>
        </div>

        {isForced && (
          <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/80 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-[12px] text-amber-800 dark:text-amber-300 leading-relaxed">
              <p className="font-semibold">Perhatian</p>
              <p className="mt-0.5">
                PIN baru harus berbeda dari PIN lama. Akses dashboard dikunci
                hingga pembaruan PIN selesai.
              </p>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 md:p-6 shadow-2xs space-y-4">
          {!canMutateOnline && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 text-[12px]">
              {isOffline ? (
                <WifiOff className="w-4 h-4 text-rose-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span>
                {isOffline
                  ? "Status Offline: Perubahan PIN membutuhkan koneksi internet."
                  : isDegraded
                    ? "Koneksi Lemah: Menunggu jaringan stabil untuk verifikasi server."
                    : "Koneksi tidak tersedia."}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="old-pin"
                  className="text-[12px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>PIN Lama</span>
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {oldPin.length}/6 digit
                </span>
              </div>
              <div className="relative">
                <input
                  id="old-pin"
                  type={showOldPin ? "text" : "password"}
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  disabled={isSubmitting}
                  autoComplete="current-password"
                  placeholder="Masukkan 6 digit PIN lama"
                  value={oldPin}
                  onChange={(e) => handlePinChange(e.target.value, setOldPin)}
                  className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-[13px] font-mono text-slate-900 dark:text-white tabular-nums tracking-widest placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPin((prev) => !prev)}
                  aria-label={
                    showOldPin ? "Sembunyikan PIN lama" : "Tampilkan PIN lama"
                  }
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  {showOldPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="new-pin"
                  className="text-[12px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>PIN Baru</span>
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {newPin.length}/6 digit
                </span>
              </div>
              <div className="relative">
                <input
                  id="new-pin"
                  type={showNewPin ? "text" : "password"}
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  disabled={isSubmitting}
                  autoComplete="new-password"
                  placeholder="Masukkan 6 digit PIN baru"
                  value={newPin}
                  onChange={(e) => handlePinChange(e.target.value, setNewPin)}
                  className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-[13px] font-mono text-slate-900 dark:text-white tabular-nums tracking-widest placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPin((prev) => !prev)}
                  aria-label={
                    showNewPin ? "Sembunyikan PIN baru" : "Tampilkan PIN baru"
                  }
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  {showNewPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="confirm-pin"
                  className="text-[12px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Konfirmasi PIN Baru</span>
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {confirmPin.length}/6 digit
                </span>
              </div>
              <div className="relative">
                <input
                  id="confirm-pin"
                  type={showConfirmPin ? "text" : "password"}
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  disabled={isSubmitting}
                  autoComplete="new-password"
                  placeholder="Ulangi 6 digit PIN baru"
                  value={confirmPin}
                  onChange={(e) =>
                    handlePinChange(e.target.value, setConfirmPin)
                  }
                  className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-[13px] font-mono text-slate-900 dark:text-white tabular-nums tracking-widest placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPin((prev) => !prev)}
                  aria-label={
                    showConfirmPin
                      ? "Sembunyikan konfirmasi PIN"
                      : "Tampilkan konfirmasi PIN"
                  }
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  {showConfirmPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={isSubmitting || !canMutateOnline}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-medium py-2.5 px-4 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {!canMutateOnline ? (
                  <>
                    <WifiOff className="w-4 h-4 shrink-0" />
                    <span>Menunggu Koneksi Internet</span>
                  </>
                ) : isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Menyimpan PIN...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>Simpan PIN Baru</span>
                  </>
                )}
              </button>

              {!isForced && (
                <button
                  type="button"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-[12px] font-medium py-2.5 px-4 transition disabled:opacity-60 cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
          <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            Tips Keamanan PIN
          </p>
          <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <li>• Gunakan kombinasi 6 angka acak yang tidak mudah ditebak.</li>
            <li>• Hindari tanggal lahir atau urutan angka berulang (mis. 123456).</li>
            <li>• Pastikan PIN baru berbeda dengan PIN lama atau bawaan sistem.</li>
          </ul>
        </div>
      </div>
    </main>
  );
}

export default function ChangePinPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-950">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 animate-pulse">
            <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
            <div className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
            <div className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
            <div className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
          </div>
        </main>
      }
    >
      <ChangePinForm />
    </Suspense>
  );
}
