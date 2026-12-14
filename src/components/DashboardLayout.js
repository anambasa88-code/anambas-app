"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Sidebar, { MENU_BY_ROLE, ROLE_LABEL, formatUnitDisplay } from "./Sidebar";
import { NetworkStatusBanner } from "@/components/NetworkStatusBanner";
import { Menu, ChevronRight } from "lucide-react";

const PROFILE_CACHE_KEY = "bs_profile_cache";

function getToken() {
  if (typeof document === "undefined") return null;
  const cookieToken = document.cookie
    .split("; ")
    .find((row) => row.startsWith("bs_token="))
    ?.split("=")[1];
  return cookieToken || localStorage.getItem("bs_token") || null;
}

async function fetchUserProfile({ signal }) {
  const token = getToken();
  if (!token) {
    const authErr = new Error("Token tidak ditemukan");
    authErr.status = 401;
    throw authErr;
  }

  const res = await fetch("/api/users/profile", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    const httpErr = new Error("Gagal memuat profil pengguna");
    httpErr.status = res.status;
    throw httpErr;
  }

  const data = await res.json();
  const profileData = {
    fullName: data?.nama_lengkap || "",
    username: data?.nickname || "",
    role: data?.peran || "",
    unitName: data?.unit?.nama_unit || data?.nama_unit || "",
    unitCode: data?.unit?.kode_unit || "",
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profileData));
      if (profileData.username) localStorage.setItem("bs_username", profileData.username);
      if (profileData.role) localStorage.setItem("bs_role", profileData.role);
    } catch {}
  }

  return profileData;
}

export default function DashboardLayout({ children, onProfileLoaded }) {
  const pathname = usePathname();
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  const [cachedInitial, setCachedInitial] = useState({
    fullName: "",
    username: "",
    role: "",
    unitName: "",
    unitCode: "",
  });

  useEffect(() => {
    try {
      const savedCache = localStorage.getItem(PROFILE_CACHE_KEY);
      if (savedCache) {
        setCachedInitial(JSON.parse(savedCache));
      } else {
        setCachedInitial((prev) => ({
          ...prev,
          username: localStorage.getItem("bs_username") || "",
          role: localStorage.getItem("bs_role") || "",
        }));
      }
    } catch {}
  }, []);

  const { data: fetchedProfile } = useQuery({
    queryKey: ["user-profile"],
    queryFn: fetchUserProfile,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const profile = fetchedProfile || cachedInitial;

  useEffect(() => {
    if (fetchedProfile) {
      onProfileLoaded?.(fetchedProfile);
    }
  }, [fetchedProfile, onProfileLoaded]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKey = (e) => e.key === "Escape" && setSidebarOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isSidebarOpen]);

  const roleLabel = ROLE_LABEL[profile.role] || "Dashboard";
  const pageLabel = MENU_BY_ROLE[profile.role]
    ?.flatMap((g) => g.items)
    .find((i) => pathname === i.href || pathname?.startsWith(`${i.href}/`))?.label;

  const isAdmin = profile.role === "ADMIN";
  const parsedUnit = formatUnitDisplay(profile.unitName, isAdmin);

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-slate-950 transition-colors duration-200">
      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <Sidebar isMobile={false} profile={profile} />
      </div>

      {/* Mobile drawer */}
      <div
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 md:hidden bg-slate-950/40 backdrop-blur-[1px] transition-opacity duration-200 ${
          isSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />
      <div
        aria-hidden={!isSidebarOpen}
        className={`fixed inset-y-0 left-0 z-50 md:hidden transition-all duration-200 ease-out ${
          isSidebarOpen ? "translate-x-0 visible" : "-translate-x-full invisible"
        }`}
      >
        <Sidebar
          isMobile={true}
          onClose={() => setSidebarOpen(false)}
          profile={profile}
        />
      </div>

      {/* Konten utama */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header desktop */}
        <header className="hidden md:flex sticky top-0 z-20 h-14 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 px-6 items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] min-w-0">
            {/* Workspace Pill dengan Logo Asli Anambas */}
            <div className="inline-flex items-center gap-2 px-2 py-1 rounded-lg bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
              <img
                src="/logos/anambas-logo.avif"
                alt="Logo Bank Sampah"
                className="w-4 h-4 object-contain shrink-0"
              />
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                {parsedUnit.name}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/50">
                {roleLabel}
              </span>
            </div>

            {pageLabel && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
                  {pageLabel}
                </span>
              </>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/logos/yayasananambas.webp"
              alt="Yayasan Anambas"
              className="h-7 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity"
            />
          </div>
        </header>

        {/* Header mobile */}
        <div className="md:hidden sticky top-0 z-30 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-5 h-5" strokeWidth={1.75} />
          </button>

          <div className="flex-1 min-w-0 flex items-center justify-center gap-2 px-2">
            <div className="w-7 h-7 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center p-1 shrink-0">
              <img
                src="/logos/anambas-logo.avif"
                alt="Logo Bank Sampah"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 text-left">
              <p className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-50 leading-tight truncate">
                {parsedUnit.name}
              </p>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                {parsedUnit.subtitle}
              </p>
            </div>
          </div>

          <img
            src="/logos/yayasananambas.webp"
            alt="Yayasan Anambas"
            className="h-6 w-auto max-w-[68px] object-contain shrink-0"
          />
        </div>

        {/* Banner Status Jaringan Global (Muncul otomatis tanpa reload) */}
        <NetworkStatusBanner />

        <main className="flex-1 overflow-x-auto">{children}</main>
      </div>
    </div>
  );
}
