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
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useMutation,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { toast } from "sonner";

function ChangePinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isForced = searchParams.get("forced") === "true";

  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showOldPin, setShowOldPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isForced) return;

    const handleBeforeUnload = (e) => {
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

  const changePinMutation = useMutation({
    mutationFn: async (payload) => {
      const token = localStorage.getItem("bs_token");
      if (!token) {
        throw new Error("UNAUTHORIZED");
      }

      const res = await fetch("/api/auth/change-pin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Gagal mengganti PIN");
      }

      return data;
    },
    onSuccess: (data) => {
      setSuccess(true);
      toast.success(data?.message || "PIN berhasil diperbarui");

      setTimeout(() => {
        const role = localStorage.getItem("bs_role");
        if (role === "ADMIN") {
          router.push("/dashboard/admin/dashboard");
        } else if (role === "PETUGAS") {
          router.push("/dashboard/petugas/dashboard");
        } else {
          router.push("/dashboard/nasabah/dashboard");
        }
      }, 1800);
    },
    onError: (err) => {
      if (err.message === "UNAUTHORIZED") {
        toast.error("Sesi tidak valid, silakan login kembali");
        setTimeout(() => router.push("/login"), 1500);
        return;
      }
      toast.error(err.message);
    },
  });

  const handlePinChange = (value, setter) => {
    const cleaned = value.replace(/[^0-9]/g, "");
    if (cleaned.length <= 6) setter(cleaned);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!oldPin || !newPin || !confirmPin) {
      toast.error("Semua field PIN wajib diisi");
      return;
    }

    if (oldPin.length !== 6 || newPin.length !== 6 || confirmPin.length !== 6) {
      toast.error("PIN harus terdiri dari 6 digit angka");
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

    changePinMutation.mutate({
      old_pin: oldPin,
      new_pin: newPin,
    });
  };

  if (success) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center shadow-2xs">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 mb-4">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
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
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 mb-3">
            <Shield className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
            {isForced ? "Ganti PIN Wajib" : "Ganti PIN Keamanan"}
          </h1>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isForced
              ? "Demi keamanan akun, Anda wajib mengganti PIN default sebelum melanjutkan."
              : "Perbarui PIN 6 digit Anda untuk menjaga keamanan transaksi."}
          </p>
        </div>

        {isForced && (
          <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/80 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-[12px] text-amber-800 dark:text-amber-300 leading-relaxed">
              <p className="font-semibold">Perhatian</p>
              <p className="mt-0.5">
                PIN baru harus berbeda dari PIN lama. Anda tidak dapat mengakses
                dashboard sebelum proses ini selesai.
              </p>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 md:p-6 shadow-2xs space-y-4"
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[12px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                PIN Lama
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {oldPin.length}/6 digit
              </span>
            </div>
            <div className="relative">
              <input
                type={showOldPin ? "text" : "password"}
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]*"
                required
                placeholder="Masukkan 6 digit PIN lama"
                value={oldPin}
                onChange={(e) => handlePinChange(e.target.value, setOldPin)}
                className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-[13px] text-slate-900 dark:text-white tabular-nums tracking-widest placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
              />
              <button
                type="button"
                onClick={() => setShowOldPin(!showOldPin)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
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
              <label className="text-[12px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                PIN Baru
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {newPin.length}/6 digit
              </span>
            </div>
            <div className="relative">
              <input
                type={showNewPin ? "text" : "password"}
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]*"
                required
                placeholder="Masukkan 6 digit PIN baru"
                value={newPin}
                onChange={(e) => handlePinChange(e.target.value, setNewPin)}
                className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-[13px] text-slate-900 dark:text-white tabular-nums tracking-widest placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
              />
              <button
                type="button"
                onClick={() => setShowNewPin(!showNewPin)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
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
              <label className="text-[12px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Konfirmasi PIN Baru
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {confirmPin.length}/6 digit
              </span>
            </div>
            <div className="relative">
              <input
                type={showConfirmPin ? "text" : "password"}
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]*"
                required
                placeholder="Ulangi 6 digit PIN baru"
                value={confirmPin}
                onChange={(e) =>
                  handlePinChange(e.target.value, setConfirmPin)
                }
                className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-[13px] text-slate-900 dark:text-white tabular-nums tracking-widest placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPin(!showConfirmPin)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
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
              disabled={changePinMutation.isPending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-medium py-2.5 px-4 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {changePinMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan PIN...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  Simpan PIN Baru
                </>
              )}
            </button>

            {!isForced && (
              <button
                type="button"
                onClick={() => router.back()}
                disabled={changePinMutation.isPending}
                className="w-full rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-[12px] font-medium py-2.5 px-4 transition disabled:opacity-60"
              >
                Batal
              </button>
            )}
          </div>
        </form>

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
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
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
    </QueryClientProvider>
  );
}