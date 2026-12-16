"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogIn,
  Eye,
  EyeOff,
  User,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Users,
  UserCog,
  Building2,
  ChevronDown,
  ArrowLeft,
  WifiOff,
  ArrowRight,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useNetwork } from "@/context/NetworkContext";
import {
  getPendingTransactions,
  saveMasterData,
  STORE_HARGA,
  STORE_NASABAH,
} from "@/lib/offlineQueue";
import { syncPendingTransactions } from "@/lib/syncManager";
import type {
  CachedProfileSnapshot,
  LoginApiResponse,
  LoginUserProfile,
  UnitOption,
  UserRole,
} from "@/types/auth";

const UNITS: UnitOption[] = [
  { id: 1, prefix: "KBU", nama: "KIABU" },
  { id: 2, prefix: "TLB", nama: "TELAGA BESAR" },
  { id: 3, prefix: "TLK", nama: "TELAGA KECIL" },
  { id: 4, prefix: "LGR", nama: "LANGIR" },
  { id: 5, prefix: "CND", nama: "CANDI" },
  { id: 6, prefix: "KMR", nama: "KUALA MARAS" },
  { id: 7, prefix: "LDK", nama: "LANDAK" },
  { id: 8, prefix: "PSN", nama: "PIASAN" },
  { id: 9, prefix: "BYT", nama: "BAYAT" },
];

const ROLES: Array<{
  value: UserRole;
  label: string;
  icon: typeof Users;
  roleCode: "N" | "P" | null;
}> = [
  { value: "NASABAH", label: "Nasabah", icon: Users, roleCode: "N" },
  { value: "PETUGAS", label: "Petugas", icon: UserCog, roleCode: "P" },
  { value: "ADMIN", label: "Admin", icon: ShieldCheck, roleCode: null },
];

const DASHBOARD_ROUTES_BY_ROLE: Record<UserRole, string[]> = {
  ADMIN: [
    "/dashboard/admin/dashboard",
    "/dashboard/admin/nasabah",
    "/dashboard/admin/petugas",
    "/dashboard/admin/master-sampah",
    "/dashboard/admin/unit-bank-sampah",
    "/dashboard/admin/riwayat-transaksi",
  ],
  PETUGAS: [
    "/dashboard/petugas/dashboard",
    "/dashboard/petugas/setor",
    "/dashboard/petugas/tarik",
    "/dashboard/petugas/nasabah",
    "/dashboard/petugas/riwayat-transaksi",
  ],
  NASABAH: [
    "/dashboard/nasabah/dashboard",
    "/dashboard/nasabah/riwayat-transaksi",
  ],
};

function getDashboardHome(role: UserRole): string {
  if (role === "ADMIN") return "/dashboard/admin/dashboard";
  if (role === "PETUGAS") return "/dashboard/petugas/dashboard";
  return "/dashboard/nasabah/dashboard";
}

function buildNickname(
  role: UserRole,
  unitPrefix: string | undefined,
  roleCode: "N" | "P" | null,
  number: string
): string {
  if (role === "ADMIN" || !unitPrefix || !roleCode || !number) return "";
  return `${unitPrefix}-${roleCode}-${number.padStart(4, "0")}`;
}

export default function LoginPage() {
  const router = useRouter();
  const {
    canMutateOnline,
    isOffline,
    isDegraded,
    reportNetworkSuccess,
    reportNetworkFailure,
  } = useNetwork();

  const [selectedRole, setSelectedRole] = useState<UserRole>("NASABAH");
  const [selectedUnit, setSelectedUnit] = useState<UnitOption | null>(null);
  const [unitDropdownOpen, setUnitDropdownOpen] = useState(false);
  const [numberInput, setNumberInput] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [pin, setPin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [offlineSession, setOfflineSession] =
    useState<CachedProfileSnapshot | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const currentRole = ROLES.find((r) => r.value === selectedRole) ?? ROLES[0];
  const isAdmin = selectedRole === "ADMIN";
  const isNasabah = selectedRole === "NASABAH";

  const nickname = isAdmin
    ? adminUsername.trim()
    : buildNickname(
        selectedRole,
        selectedUnit?.prefix,
        currentRole.roleCode,
        numberInput
      );

  const nicknameValid = isAdmin
    ? adminUsername.trim().length > 0
    : /^[A-Z]{3}-[NP]-\d{4}$/.test(nickname);

  // Deteksi sesi lokal yang masih tersimpan agar user tidak terkunci saat offline
  useEffect(() => {
    try {
      const token = localStorage.getItem("bs_token");
      const rawProfile = localStorage.getItem("bs_cached_profile");
      const fallbackRole = localStorage.getItem("bs_role") as UserRole | null;
      const fallbackUsername = localStorage.getItem("bs_username");

      if (!token) return;

      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as CachedProfileSnapshot;
        if (parsed?.role) {
          setOfflineSession(parsed);
          return;
        }
      }

      if (fallbackRole && fallbackUsername) {
        setOfflineSession({
          nickname: fallbackUsername,
          fullName: fallbackUsername,
          role: fallbackRole,
          unitId: null,
          unitName: "",
        });
      }
    } catch {
      // Abaikan jika storage tidak valid
    }
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setUnitDropdownOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUnitDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setSelectedUnit(null);
    setNumberInput("");
    setAdminUsername("");
    setPin("");
    setUnitDropdownOpen(false);
  };

  const handleSelectUnit = (unit: UnitOption) => {
    setSelectedUnit(unit);
    setUnitDropdownOpen(false);
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNumberInput(e.target.value.replace(/\D/g, "").slice(0, 4));
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
  };

  const preparePostLoginOfflineState = async (user: LoginUserProfile) => {
    const prevUsername = localStorage.getItem("bs_username");
    const isAccountChanged = prevUsername && prevUsername !== user.nickname;

    // Bersihkan cache query & master lokal saat ganti akun agar data tidak tercampur
    if (isAccountChanged) {
      localStorage.removeItem("bs_rq_cache_v1");
      const pending = await getPendingTransactions();
      if (pending.length === 0) {
        await Promise.all([
          saveMasterData(STORE_NASABAH, []),
          saveMasterData(STORE_HARGA, []),
        ]);
      }
    }

    const matchedUnit = UNITS.find((u) => u.id === user.bank_sampah_id);
    const profileSnapshot: CachedProfileSnapshot = {
      nickname: user.nickname,
      fullName: user.nama_lengkap || user.nickname,
      role: user.peran,
      unitId: user.bank_sampah_id ?? matchedUnit?.id ?? null,
      unitName: user.nama_unit || matchedUnit?.nama || "",
    };

    localStorage.setItem("bs_cached_profile", JSON.stringify(profileSnapshot));

    const roleRoutes = DASHBOARD_ROUTES_BY_ROLE[user.peran] ?? [];
    roleRoutes.forEach((route) => router.prefetch(route));

    if (typeof navigator !== "undefined" && navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: "WARMUP_DASHBOARD",
        routes: roleRoutes,
      });
    }

    if (!isAccountChanged) {
      syncPendingTransactions().catch(() => {});
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!canMutateOnline) {
      toast.error(
        isOffline
          ? "Perangkat sedang offline. Hubungkan internet untuk masuk akun baru."
          : "Koneksi internet tidak stabil. Periksa jaringan Anda sebelum login."
      );
      return;
    }

    if (!isAdmin && !selectedUnit) {
      toast.error("Pilih unit bank sampah terlebih dahulu");
      return;
    }
    if (!nicknameValid) {
      toast.error(
        isAdmin ? "Username admin wajib diisi" : "Masukkan 4 digit nomor akun"
      );
      return;
    }
    if (pin.length !== 6) {
      toast.error("PIN harus terdiri dari 6 digit");
      return;
    }

    setIsSubmitting(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15_000);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, pin }),
        signal: controller.signal,
      });

      const data = (await res.json()) as LoginApiResponse;
      if (!res.ok) {
        toast.error(data?.message || "Login gagal");
        return;
      }

      const { token, user } = data;
      if (!token || !user) {
        toast.error("Data autentikasi tidak lengkap");
        return;
      }

      reportNetworkSuccess();

      document.cookie = `bs_token=${token}; path=/; max-age=${
        30 * 24 * 60 * 60
      }; SameSite=Lax`;
      localStorage.setItem("bs_token", token);
      localStorage.setItem("bs_role", user.peran);
      localStorage.setItem("bs_username", user.nickname);

      await preparePostLoginOfflineState(user);

      toast.success("Login berhasil");

      if (user.must_change_pin) {
        router.push("/auth/change-pin?forced=true");
        return;
      }

      router.push(getDashboardHome(user.peran));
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

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-slate-50 text-slate-700 antialiased selection:bg-emerald-500/20 selection:text-emerald-900">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 mb-3 shadow-2xs">
            <User className="w-5 h-5" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Masuk Akun
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Sistem Manajemen Bank Sampah Anambas
          </p>
        </div>

        {!canMutateOnline && offlineSession && (
          <div className="mb-4 p-4 rounded-xl border border-amber-200 bg-amber-50/90 shadow-2xs">
            <div className="flex items-start gap-2.5">
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-amber-900">
                  Mode Cache Offline Tersedia
                </p>
                <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                  Sesi aktif terdeteksi untuk{" "}
                  <span className="font-mono font-semibold tabular-nums">
                    {offlineSession.nickname}
                  </span>
                  . Buka dashboard offline tanpa login ulang.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    router.push(getDashboardHome(offlineSession.role))
                  }
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-900 text-xs font-medium hover:bg-amber-100/60 transition-colors cursor-pointer"
                >
                  <span>Lanjutkan ke Dashboard Offline</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="p-5 sm:p-6 rounded-xl border border-slate-200/80 shadow-2xs bg-white">
          {!canMutateOnline && (
            <div className="mb-4 flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-xs">
              {isOffline ? (
                <WifiOff className="w-4 h-4 text-rose-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span>
                {isOffline
                  ? "Status Offline: Login akun baru membutuhkan koneksi internet."
                  : isDegraded
                    ? "Koneksi Lemah: Menunggu jaringan stabil untuk verifikasi server."
                    : "Koneksi tidak tersedia."}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2 block">
                Login Sebagai
              </label>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(({ value, label, icon: Icon }) => {
                  const active = selectedRole === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleRoleChange(value)}
                      className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-emerald-500 bg-emerald-50/70 text-emerald-700"
                          : "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 bg-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {!isAdmin && (
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Unit Bank Sampah</span>
                </label>
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={unitDropdownOpen}
                    disabled={isSubmitting}
                    onClick={() => setUnitDropdownOpen((o) => !o)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-colors bg-white cursor-pointer ${
                      unitDropdownOpen
                        ? "border-emerald-500 ring-2 ring-emerald-500/15"
                        : selectedUnit
                          ? "border-slate-300 text-slate-900"
                          : "border-slate-200 text-slate-400 hover:border-slate-300"
                    }`}
                  >
                    {selectedUnit ? (
                      <span className="flex items-center gap-2 text-slate-900 font-medium">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-mono font-semibold tabular-nums">
                          {selectedUnit.prefix}
                        </span>
                        <span className="text-xs sm:text-sm">
                          {selectedUnit.nama}
                        </span>
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm text-slate-400">
                        Pilih unit bank sampah...
                      </span>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                        unitDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {unitDropdownOpen && (
                    <div className="absolute z-20 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                      <div className="max-h-56 overflow-y-auto py-1">
                        {UNITS.map((unit) => {
                          const isSelected = selectedUnit?.id === unit.id;
                          return (
                            <button
                              key={unit.id}
                              type="button"
                              onClick={() => handleSelectUnit(unit)}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm hover:bg-slate-50 transition-colors text-left cursor-pointer ${
                                isSelected
                                  ? "bg-emerald-50/70 text-emerald-800 font-medium"
                                  : "text-slate-700"
                              }`}
                            >
                              <span
                                className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold shrink-0 tabular-nums ${
                                  isSelected
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {unit.prefix}
                              </span>
                              <span className="truncate">{unit.nama}</span>
                              {isSelected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!isAdmin && (
              <div>
                <label
                  htmlFor="nomor-akun"
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Nomor Akun</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="shrink-0 px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs sm:text-sm font-mono font-semibold text-slate-600 min-w-[100px] text-center tabular-nums">
                    {selectedUnit
                      ? `${selectedUnit.prefix}-${currentRole.roleCode}-`
                      : "???-?-"}
                  </div>
                  <input
                    id="nomor-akun"
                    type="text"
                    inputMode="numeric"
                    placeholder="0001"
                    value={numberInput}
                    onChange={handleNumberChange}
                    maxLength={4}
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-colors outline-none"
                  />
                </div>
                <div className="flex items-center justify-between text-xs mt-1.5">
                  {nicknameValid ? (
                    <span className="text-emerald-600 font-medium font-mono tabular-nums">
                      ID: {nickname}
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      {!selectedUnit
                        ? "Pilih unit dahulu"
                        : "Masukkan 4 digit nomor akun"}
                    </span>
                  )}
                  <span className="text-slate-400 tabular-nums">
                    {numberInput.length}/4
                  </span>
                </div>

                {isNasabah && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200/80 bg-slate-50/70 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Tidak tahu nomor ID Anda?</span>
                    </span>
                    <Link
                      href="/#kontak-bank-sampah"
                      className="inline-flex items-center gap-1 font-medium text-emerald-600 hover:text-emerald-700 hover:underline shrink-0"
                    >
                      <span>Tanya Petugas Unit</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {isAdmin && (
              <div>
                <label
                  htmlFor="admin-username"
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Username Admin</span>
                </label>
                <div className="relative">
                  <input
                    id="admin-username"
                    type="text"
                    placeholder="Masukkan username admin"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    autoComplete="username"
                    maxLength={30}
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-9 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-colors outline-none"
                  />
                  {nicknameValid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="pin-input"
                className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>PIN (6 digit)</span>
              </label>
              <div className="relative">
                <input
                  id="pin-input"
                  type={showPin ? "text" : "password"}
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="••••••"
                  value={pin}
                  onChange={handlePinChange}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-10 text-sm font-mono tracking-widest tabular-nums text-slate-900 bg-white focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-colors outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((p) => !p)}
                  aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 tabular-nums">
                {pin.length}/6 digit
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !canMutateOnline}
              className="w-full rounded-lg py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
            >
              {!canMutateOnline ? (
                <>
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>Menunggu Koneksi Internet</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>
                    {isSubmitting
                      ? "Memproses..."
                      : `Masuk sebagai ${currentRole.label}`}
                  </span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Kembali ke{" "}
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 hover:underline font-medium"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>halaman utama</span>
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          © {new Date().getFullYear()} Yayasan Anambas. All rights reserved.
        </p>
      </div>
    </main>
  );
}
