"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { LayoutDashboard, History, Users, Wallet, LogOut, X, Recycle, Building2, Scale, PanelLeftClose, PanelLeftOpen, MapPin, } from "lucide-react";

const MENU_BY_ROLE = {
  NASABAH: [
    {
      group: "Menu Utama",
      items: [
        { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/nasabah/dashboard" },
        { icon: History, label: "Riwayat", href: "/dashboard/nasabah/riwayat" },
        { icon: Scale, label: "Koreksi Saldo", href: "/dashboard/nasabah/saldo-adjustments" },
      ],
    },
  ],
  PETUGAS: [
    {
      group: "Operasional",
      items: [
        { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/petugas/dashboard" },
        { icon: Users, label: "Daftar Nasabah", href: "/dashboard/petugas/daftar-nasabah" },
        { icon: History, label: "Riwayat Transaksi", href: "/dashboard/petugas/transaksi" },
      ],
    },
    {
      group: "Pengaturan",
      items: [
        { icon: Wallet, label: "Harga Lokal", href: "/dashboard/petugas/harga-lokal" },
        { icon: Scale, label: "Koreksi Saldo", href: "/dashboard/petugas/saldo-adjustments" },
      ],
    },
  ],
  ADMIN: [
    {
      group: "Ringkasan",
      items: [
        { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/admin/dashboard" },
      ],
    },
    {
      group: "Manajemen Data",
      items: [
        { icon: Users, label: "Daftar Petugas", href: "/dashboard/admin/daftar-petugas" },
        { icon: Recycle, label: "Master Sampah", href: "/dashboard/admin/master-sampah" },
        { icon: Building2, label: "Unit Bank Sampah", href: "/dashboard/admin/unit-bank-sampah" },
      ],
    },
  ],
};

export default function Sidebar({
  isMobile = false,
  isOpen = false,
  onClose,
  profile = {},
}) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { fullName, role, unitName } = profile;
  const menuGroups = MENU_BY_ROLE[role] || [];

  const handleLogout = () => {
    toast.warning("Yakin ingin keluar?", {
      action: {
        label: "Ya, Keluar",
        onClick: () => {
          document.cookie = "bs_token=; path=/; max-age=0";
          localStorage.clear();
          toast.success("Berhasil logout");
          setTimeout(() => {
            window.location.href = "/auth/login";
          }, 300);
        },
      },
      cancel: { label: "Batal", onClick: () => {} },
      duration: 5000,
    });
  };

  const collapsed = !isMobile && isCollapsed;

  const sidebarClasses = isMobile
    ? `w-56 h-full bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col shadow-xl transform transition-transform duration-300 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`
    : `${
        collapsed ? "w-[66px]" : "w-56"
      } h-screen bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col sticky top-0 shrink-0 transition-all duration-200`;

  const initials = fullName
    ? fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  return (
    <aside className={sidebarClasses}>
      {/* Brand Header */}
      <div className="h-14 px-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 p-1">
            <img
              src="/logos/anambas-logo.avif"
              alt="Logo Bank Sampah"
              className="w-full h-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <h2 className="text-[12.5px] font-bold text-slate-900 dark:text-white leading-none truncate">
                {unitName || "Bank Sampah"}
              </h2>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 truncate">
                Anambas Digital
              </p>
            </div>
          )}
        </div>

        {/* Tombol Collapse Desktop / Close Mobile */}
        {isMobile ? (
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => setIsCollapsed(true)}
              title="Perkecil sidebar"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          )
        )}
      </div>

      {/* Tombol Expand saat mode collapsed */}
      {collapsed && (
        <div className="pt-2.5 flex justify-center">
          <button
            onClick={() => setIsCollapsed(false)}
            title="Perluas sidebar"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Menu */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {menuGroups.map((group) => (
          <div key={group.group}>
            {!collapsed && (
              <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.group}
              </p>
            )}
            <nav className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    onClick={isMobile ? onClose : undefined}
                    className={`flex items-center ${
                      collapsed ? "justify-center px-0 py-2" : "gap-2.5 px-2.5 py-1.5"
                    } rounded-lg text-[12.5px] transition-all ${
                      isActive
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold ring-1 ring-slate-200/80 dark:ring-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200 font-medium"
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom Area: Wilayah Card + User Profile + Logout */}
      <div className="p-2.5 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
        {/* Info Card (pengisi proporsi seperti kartu Plan di referensi SaaS) */}
        {!collapsed && (
          <div className="p-2.5 rounded-lg bg-gradient-to-br from-emerald-50/80 to-slate-50 dark:from-emerald-950/30 dark:to-slate-900 border border-emerald-200/50 dark:border-emerald-800/40">
            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="text-[10px] font-semibold uppercase tracking-wider">
                Wilayah Kerja
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 mt-1 truncate">
              {unitName || "Kab. Kepulauan Anambas"}
            </p>
          </div>
        )}

        {/* User Profile */}
        {fullName ? (
          <div
            className={`flex items-center ${
              collapsed ? "justify-center p-1.5" : "gap-2 p-1.5"
            } rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60`}
          >
            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p
                  className="text-[11.5px] font-semibold text-slate-800 dark:text-white truncate leading-tight"
                  title={fullName}
                >
                  {fullName}
                </p>
                <p className="text-[9.5px] font-medium text-emerald-600 dark:text-emerald-400 uppercase mt-0.5 truncate">
                  {role}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 p-1.5 animate-pulse">
            <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
            {!collapsed && (
              <div className="space-y-1 flex-1">
                <div className="h-2.5 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-2 w-12 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            )}
          </div>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          title={collapsed ? "Keluar Akun" : undefined}
          className={`w-full flex items-center ${
            collapsed ? "justify-center px-0 py-1.5" : "gap-2 px-2 py-1.5"
          } rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/80 dark:hover:bg-red-950/30 transition-colors text-[11.5px] font-medium`}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>Keluar</span>}
        </button>
      </div>
    </aside>
  );
}