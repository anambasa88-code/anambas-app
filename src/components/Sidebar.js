"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  LayoutDashboard,
  History,
  Users,
  Wallet,
  LogOut,
  X,
  Recycle,
  Building2,
  Scale,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

export const MENU_BY_ROLE = {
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

export const ROLE_LABEL = {
  NASABAH: "Nasabah",
  PETUGAS: "Petugas",
  ADMIN: "Admin Pusat",
};

/**
 * Mengubah format mentah database seperti "LANGIR(BANK-SAMPAH)"
 * menjadi tampilan bersih: { name: "Unit Langir", subtitle: "Bank Sampah" }
 */
export function formatUnitDisplay(rawUnitName, isAdmin = false) {
  if (isAdmin) {
    return {
      name: "Pusat Anambas",
      subtitle: "Semua Unit Operasional",
    };
  }

  if (!rawUnitName) {
    return {
      name: "Anambas Digital",
      subtitle: "Bank Sampah Unit",
    };
  }

  const match = rawUnitName.match(/^([^(]+)(?:\(([^)]+)\))?$/);
  const rawMain = (match?.[1] || rawUnitName).trim();
  const rawBracket = (match?.[2] || "").replace(/[-_]+/g, " ").trim();

  const toTitleCase = (str) =>
    str
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const cleanMain = toTitleCase(rawMain);
  const displayName = cleanMain.toLowerCase().startsWith("unit")
    ? cleanMain
    : `Unit ${cleanMain}`;

  const cleanSubtitle = rawBracket
    ? toTitleCase(rawBracket)
    : "Bank Sampah Unit";

  return {
    name: displayName,
    subtitle: cleanSubtitle,
  };
}

const COLLAPSE_KEY = "bs_sidebar_collapsed";

function Tooltip({ label, sublabel, enabled = true, className = "", children }) {
  const [pos, setPos] = useState(null);

  if (!enabled) return children;

  const show = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ left: r.right + 10, top: r.top + r.height / 2 });
  };
  const hide = () => setPos(null);

  return (
    <div
      className={className}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {pos && (
        <span
          role="tooltip"
          style={{ left: pos.left, top: pos.top }}
          className="fixed z-[60] -translate-y-1/2 pointer-events-none whitespace-nowrap rounded-lg bg-slate-900 dark:bg-slate-100 px-2.5 py-1.5 text-[12px] font-medium text-white dark:text-slate-900 shadow-lg"
        >
          <span className="block leading-tight">{label}</span>
          {sublabel && (
            <span className="block text-[10.5px] opacity-75 font-normal mt-0.5 leading-tight">
              {sublabel}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function MenuSkeleton({ collapsed }) {
  return (
    <div className="animate-pulse space-y-5" aria-hidden="true">
      <div className="space-y-1.5">
        {!collapsed && (
          <div className="h-2 w-16 mx-2.5 mb-2 rounded bg-slate-100 dark:bg-slate-800" />
        )}
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`flex items-center ${
              collapsed ? "justify-center h-9" : "gap-2.5 px-2.5 h-8"
            }`}
          >
            <div className="w-4 h-4 rounded bg-slate-200 dark:bg-slate-800 shrink-0" />
            {!collapsed && (
              <div
                className="h-2.5 rounded bg-slate-200 dark:bg-slate-800"
                style={{ width: `${[72, 60, 80][i]}%` }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Sidebar({ isMobile = false, onClose, profile = {} }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const { fullName, role, unitName } = profile;
  const menuGroups = MENU_BY_ROLE[role] || [];
  const isAdmin = role === "ADMIN";
  const parsedUnit = formatUnitDisplay(unitName, isAdmin);

  useEffect(() => {
    try {
      setIsCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {}
  }, []);

  const toggleCollapse = (next) => {
    setIsCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } catch {}
  };

  const handleLogout = () => {
    toast.warning("Yakin ingin keluar?", {
      action: {
        label: "Ya, keluar",
        onClick: () => {
          document.cookie = "bs_token=; path=/; max-age=0";
          localStorage.clear();
          queryClient.clear();
          toast.success("Berhasil keluar");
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

  const initials = fullName
    ? fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const asideClasses = isMobile
    ? "w-64 h-full shadow-2xl"
    : `${collapsed ? "w-[64px]" : "w-60"} h-screen sticky top-0 shrink-0 transition-[width] duration-200`;

  const iconBtn =
    "inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:focus-visible:ring-slate-600";

  return (
    <aside
      className={`${asideClasses} flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800`}
    >
      {/* Brand Header dengan Logo Asli Anambas + Nama Unit Rapi */}
      <div
        className={`h-14 shrink-0 border-b border-slate-200/70 dark:border-slate-800 flex items-center ${
          collapsed ? "justify-center px-0" : "justify-between px-3.5"
        }`}
      >
        <Tooltip
          label={parsedUnit.name}
          sublabel={`${parsedUnit.subtitle} - ${ROLE_LABEL[role] || "Pengguna"}`}
          enabled={collapsed}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden p-1 shadow-2xs">
                <img
                  src="/logos/anambas-logo.avif"
                  alt="Logo Bank Sampah Anambas"
                  className="w-full h-full object-contain"
                />
              </div>
              <span
                title="Unit Aktif"
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
              />
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <h2
                  className="text-[13.5px] font-bold text-slate-900 dark:text-slate-50 leading-tight truncate tracking-tight"
                  title={unitName || parsedUnit.name}
                >
                  {parsedUnit.name}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                  {parsedUnit.subtitle}
                </p>
              </div>
            )}
          </div>
        </Tooltip>

        {isMobile ? (
          <button
            onClick={onClose}
            aria-label="Tutup menu"
            className={`${iconBtn} w-7 h-7`}
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => toggleCollapse(true)}
              aria-label="Perkecil sidebar"
              title="Perkecil sidebar"
              className={`${iconBtn} w-7 h-7`}
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Tombol Perluas saat Sidebar Collapsed */}
      {collapsed && (
        <div className="px-2.5 pt-3 pb-1 flex justify-center">
          <Tooltip label="Perluas sidebar">
            <button
              onClick={() => toggleCollapse(false)}
              aria-label="Perluas sidebar"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 text-slate-500 dark:text-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-50 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      )}

      {/* Navigasi Utama */}
      <nav
        aria-label="Navigasi utama"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
      >
        {!role && <MenuSkeleton collapsed={collapsed} />}

        {menuGroups.map((group) => (
          <div key={group.group}>
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.group}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Tooltip label={item.label} enabled={collapsed}>
                      <Link
                        href={item.href}
                        aria-label={collapsed ? item.label : undefined}
                        aria-current={isActive ? "page" : undefined}
                        onClick={isMobile ? onClose : undefined}
                        className={`group relative flex items-center rounded-lg text-[13px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:focus-visible:ring-slate-600 ${
                          collapsed ? "justify-center h-9" : "gap-2.5 px-2.5 h-8.5 py-1.5"
                        } ${
                          isActive
                            ? "bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100"
                        }`}
                      >
                        {isActive && !collapsed && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                        )}
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300"
                          }`}
                          strokeWidth={isActive ? 2 : 1.75}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer Profil & Platform Branding */}
      <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800 p-2.5 space-y-2">
        {fullName ? (
          <div
            className={`flex items-center ${
              collapsed ? "flex-col gap-2" : "gap-2.5 px-1.5 py-1"
            }`}
          >
            <Tooltip
              label={fullName}
              sublabel={`${ROLE_LABEL[role] || role} - ${parsedUnit.name}`}
              enabled={collapsed}
              className="shrink-0"
            >
              <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center text-[11px] font-semibold shrink-0">
                {initials}
              </div>
            </Tooltip>

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p
                  className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-50 truncate leading-tight"
                  title={fullName}
                >
                  {fullName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                  {ROLE_LABEL[role] || role}
                </p>
              </div>
            )}

            <Tooltip label="Keluar" enabled={!isMobile} className="shrink-0">
              <button
                onClick={handleLogout}
                aria-label="Keluar"
                className={`${iconBtn} w-8 h-8 shrink-0 hover:!text-rose-600 hover:!bg-rose-50 dark:hover:!text-rose-400 dark:hover:!bg-rose-950/30`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 px-1.5 py-1 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
            {!collapsed && (
              <div className="space-y-1.5 flex-1">
                <div className="h-2.5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-2 w-14 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            )}
          </div>
        )}

        {!collapsed && (
          <div className="px-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10.5px] text-slate-400 dark:text-slate-500">
            <span className="font-medium">Anambas Digital</span>
            <span className="tabular-nums">v2.0</span>
          </div>
        )}
      </div>
    </aside>
  );
}