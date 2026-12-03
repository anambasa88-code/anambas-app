"use client";

import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import { Menu } from "lucide-react";

export default function DashboardLayout({ children, onProfileLoaded }) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState({
    fullName: "",
    username: "",
    role: "",
    unitName: "",
  });

  useEffect(() => {
    setProfile((p) => ({
      ...p,
      username: localStorage.getItem("bs_username") || "",
      role: localStorage.getItem("bs_role") || "",
    }));

    const fetchProfile = async () => {
      try {
        const token = document.cookie
          .split("; ")
          .find((row) => row.startsWith("bs_token="))
          ?.split("=")[1];

        const res = await fetch("/api/users/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          const profileData = {
            fullName: data.nama_lengkap || "",
            username: data.nickname || "",
            role: data.peran || "",
            unitName: data.unit?.nama_unit || "",
          };

          setProfile(profileData);
          onProfileLoaded?.(profileData);
        }
      } catch (err) {
        console.error("Gagal fetch profile:", err);
      }
    };

    fetchProfile();
  }, []);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-slate-950 transition-colors duration-300">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar isMobile={false} profile={profile} />
      </div>

      {/* Mobile Sidebar Drawer */}
      {isSidebarOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 md:hidden">
            <Sidebar
              isMobile={true}
              isOpen={isSidebarOpen}
              onClose={() => setSidebarOpen(false)}
              profile={profile}
            />
          </div>
        </>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F4F6F8] dark:bg-slate-950">
        {/* Desktop Top Header (Sejajar dengan Logo Sidebar h-14) */}
        <header className="hidden md:flex sticky top-0 z-20 h-14 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-6 items-center justify-between">
          <div className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400">
            <span>Panel</span>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-medium text-slate-800 dark:text-slate-200 capitalize">
              {profile.role ? profile.role.toLowerCase() : "Dashboard"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sistem Aktif
            </span>
          </div>
        </header>

        {/* Mobile Header */}
        <div className="md:hidden sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 h-14 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Open Menu"
          >
            <Menu className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </button>

          <div className="flex items-center gap-2">
            <img
              src="/logos/anambas-logo.avif"
              alt="Logo"
              className="w-6 h-6 object-contain"
            />
            <div className="text-left">
              <p className="text-[12px] font-bold text-slate-800 dark:text-white leading-none">
                {profile.unitName || "Bank Sampah"}
              </p>
              {profile.role && (
                <p className="text-[9px] font-semibold text-emerald-600 uppercase tracking-wider mt-0.5">
                  {profile.role}
                </p>
              )}
            </div>
          </div>

          <div className="w-8" />
        </div>

        <main className="flex-1 overflow-x-auto">{children}</main>
      </div>
    </div>
  );
}
