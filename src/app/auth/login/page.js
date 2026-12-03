"use client";

import { useState, useRef, useEffect } from "react";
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
} from "lucide-react";
import { toast } from "sonner";

const UNITS = [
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

const ROLES = [
  { value: "NASABAH", label: "Nasabah", icon: Users, roleCode: "N" },
  { value: "PETUGAS", label: "Petugas", icon: UserCog, roleCode: "P" },
  { value: "ADMIN", label: "Admin", icon: ShieldCheck, roleCode: null },
];

function buildNickname(role, unitPrefix, roleCode, number) {
  if (role === "ADMIN" || !unitPrefix || !number) return "";
  return `${unitPrefix}-${roleCode}-${number.padStart(4, "0")}`;
}

export default function LoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState("NASABAH");
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [unitDropdownOpen, setUnitDropdownOpen] = useState(false);
  const [numberInput, setNumberInput] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [pin, setPin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPin, setShowPin] = useState(false);

  const dropdownRef = useRef(null);
  const currentRole = ROLES.find((r) => r.value === selectedRole);
  const isAdmin = selectedRole === "ADMIN";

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

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUnitDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setUnitDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setSelectedUnit(null);
    setNumberInput("");
    setAdminUsername("");
    setPin("");
    setUnitDropdownOpen(false);
  };

  const handleSelectUnit = (unit) => {
    setSelectedUnit(unit);
    setUnitDropdownOpen(false);
  };

  const handleNumberChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 4);
    setNumberInput(val);
  };

  const handlePinChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
    setPin(val);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (isSubmitting) return;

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
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, pin }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.message || "Login gagal");
        return;
      }

      const { token, user } = data;
      if (!token) {
        toast.error("Token autentikasi tidak ditemukan");
        return;
      }

      document.cookie = `bs_token=${token}; path=/; max-age=${
        30 * 24 * 60 * 60
      }; SameSite=Lax`;
      localStorage.setItem("bs_token", token);
      localStorage.setItem("bs_role", user.peran);
      localStorage.setItem("bs_username", user.nickname);

      toast.success("Login berhasil");

      if (user.must_change_pin) {
        router.push("/auth/change-pin?forced=true");
        return;
      }

      if (user.peran === "ADMIN") {
        router.push("/dashboard/admin/dashboard");
      } else if (user.peran === "PETUGAS") {
        router.push("/dashboard/petugas/dashboard");
      } else {
        router.push("/dashboard/nasabah/dashboard");
      }
    } catch (err) {
      console.error("Login error:", err);
      toast.error("Terjadi kesalahan koneksi server");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-gradient-to-br from-green-50 via-green-100 to-green-50">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-green-100 border border-green-200/80 text-green-600 mb-3 shadow-2xs">
            <User className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            Masuk Akun
          </h1>
          <p className="text-sm text-gray-600 mt-1">Bank Sampah Anambas</p>
        </div>

        {/* Card */}
        <div className="p-6 sm:p-7 rounded-3xl border border-green-200/90 shadow-xl bg-white">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Pilih Role */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-600 mb-2 block">
                Login Sebagai
              </label>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(({ value, label, icon: Icon }) => {
                  const active = selectedRole === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleRoleChange(value)}
                      className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "border-green-500 bg-green-50 text-green-700 shadow-2xs"
                          : "border-gray-200 text-gray-500 hover:border-green-300 hover:text-green-600 bg-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2a. Custom Dropdown Unit (non-Admin) */}
            {!isAdmin && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-600 flex items-center gap-1.5 mb-1.5">
                  <Building2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <span>Unit Bank Sampah</span>
                </label>
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={unitDropdownOpen}
                    onClick={() => setUnitDropdownOpen((o) => !o)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-all bg-white cursor-pointer ${
                      unitDropdownOpen
                        ? "border-green-500 ring-2 ring-green-100"
                        : selectedUnit
                          ? "border-green-400 text-gray-800"
                          : "border-gray-300 text-gray-400 hover:border-green-300"
                    }`}
                  >
                    {selectedUnit ? (
                      <span className="flex items-center gap-2 text-gray-800 font-medium">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-green-100 text-green-700 text-[11px] font-mono font-bold">
                          {selectedUnit.prefix}
                        </span>
                        <span>{selectedUnit.nama}</span>
                      </span>
                    ) : (
                      <span className="text-gray-400">
                        Pilih unit bank sampah...
                      </span>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${
                        unitDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {unitDropdownOpen && (
                    <div className="absolute z-20 mt-1.5 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                      <div className="max-h-56 overflow-y-auto py-1">
                        {UNITS.map((unit) => {
                          const isSelected = selectedUnit?.id === unit.id;
                          return (
                            <button
                              key={unit.id}
                              type="button"
                              onClick={() => handleSelectUnit(unit)}
                              className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs sm:text-sm hover:bg-green-50 transition-colors text-left cursor-pointer ${
                                isSelected
                                  ? "bg-green-50 text-green-700 font-medium"
                                  : "text-gray-700"
                              }`}
                            >
                              <span
                                className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-mono font-bold shrink-0 ${
                                  isSelected
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {unit.prefix}
                              </span>
                              <span className="truncate">{unit.nama}</span>
                              {isSelected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-green-600 ml-auto shrink-0" />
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

            {/* 2b. Nomor Akun (non-Admin) */}
            {!isAdmin && (
              <div>
                <label
                  htmlFor="nomor-akun"
                  className="text-xs font-semibold uppercase tracking-wider text-gray-600 flex items-center gap-1.5 mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <span>Nomor Akun</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="shrink-0 px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs sm:text-sm font-mono font-semibold text-gray-600 min-w-[104px] text-center">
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
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white focus:ring-2 focus:ring-green-200 focus:border-green-500 transition outline-none"
                  />
                </div>
                <div className="flex items-center justify-between text-xs mt-1.5">
                  {nicknameValid ? (
                    <span className="text-green-600 font-semibold">
                      Nickname: {nickname}
                    </span>
                  ) : (
                    <span className="text-gray-400">
                      {!selectedUnit
                        ? "Pilih unit dahulu"
                        : "Masukkan 4 digit nomor akun"}
                    </span>
                  )}
                  <span className="text-gray-400 tabular-nums">
                    {numberInput.length}/4
                  </span>
                </div>
              </div>
            )}

            {/* 2c. Username Admin */}
            {isAdmin && (
              <div>
                <label
                  htmlFor="admin-username"
                  className="text-xs font-semibold uppercase tracking-wider text-gray-600 flex items-center gap-1.5 mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-green-600 shrink-0" />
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
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 pr-9 text-sm bg-white focus:ring-2 focus:ring-green-200 focus:border-green-500 transition outline-none"
                  />
                  {nicknameValid && (
                    <CheckCircle2 className="w-4 h-4 text-green-600 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>
            )}

            {/* 3. PIN */}
            <div>
              <label
                htmlFor="pin-input"
                className="text-xs font-semibold uppercase tracking-wider text-gray-600 flex items-center gap-1.5 mb-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-green-600 shrink-0" />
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
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 pr-10 text-sm font-mono tracking-widest tabular-nums bg-white focus:ring-2 focus:ring-green-200 focus:border-green-500 transition outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((p) => !p)}
                  aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1.5 tabular-nums">
                {pin.length}/6 digit
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl py-3 px-4 text-sm font-semibold text-white bg-gradient-to-r from-green-600 to-green-500 shadow-md hover:shadow-green-500/30 hover:from-green-500 hover:to-green-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>
                {isSubmitting
                  ? "Memproses..."
                  : `Masuk sebagai ${currentRole.label}`}
              </span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
            Kembali ke{" "}
            <a
              href="/"
              className="inline-flex items-center gap-1 text-green-600 hover:underline font-medium"
            >
              <ArrowLeft className="w-3 h-3" />
              halaman utama
            </a>
          </div>
        </div>

        <p className="text-center text-xs text-gray-500 mt-6">
          © {new Date().getFullYear()} Bank Sampah Anambas. All rights reserved.
        </p>
      </div>
    </main>
  );
}
