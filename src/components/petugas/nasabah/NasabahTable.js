"use client";

import { useState, useRef, useEffect } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  KeyRound,
  LockOpen,
  ChevronLeft,
  ChevronRight,
  Inbox,
  ShieldAlert,
  Pencil,
  MoreHorizontal,
} from "lucide-react";

const formatRp = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(n) || 0);

// ── Gender Text (Tanpa Pill/Div Pembungkus, Beda Warna Teks & Titik) ──────
function GenderText({ value }) {
  if (!value) {
    return <span className="text-[12px] text-slate-400">-</span>;
  }

  const isLaki = value === "LAKI_LAKI";
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${
        isLaki
          ? "text-sky-600 dark:text-sky-400"
          : "text-indigo-600 dark:text-indigo-400"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isLaki ? "bg-sky-500" : "bg-indigo-500"
        }`}
      />
      {isLaki ? "Laki-laki" : "Perempuan"}
    </span>
  );
}

// ── Dropdown Aksi Pengaturan (Edit, Reset PIN, Buka Blokir) ───────────────
function RowActionMenu({ nasabah, isRowLoading, onEdit, onResetPin, onUnblock }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div ref={menuRef} className="relative inline-flex items-center justify-end">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={isRowLoading}
        aria-label="Opsi pengaturan nasabah"
        className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors shadow-2xs cursor-pointer"
      >
        <MoreHorizontal className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-30 w-40 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-1 text-left">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onEdit?.(nasabah);
            }}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-slate-400" />
            <span>Edit Profil</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onResetPin?.(nasabah.id_user, nasabah.nama_lengkap);
            }}
            disabled={isRowLoading}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset PIN</span>
          </button>

          {nasabah.is_blocked && (
            <>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onUnblock?.(nasabah.id_user, nasabah.nama_lengkap);
                }}
                disabled={isRowLoading}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <LockOpen className="w-3.5 h-3.5" />
                <span>Buka Blokir</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Skeleton Loading State ────────────────────────────────────────────────
function TableSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
              {["No", "Nasabah", "NIK", "Gender", "Desa", "Alamat", "Saldo Aktif", "Transaksi", "Aksi"].map(
                (h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${
                      i === 6 ? "text-right" : i === 7 ? "text-center" : i === 8 ? "text-right" : ""
                    }`}
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/80">
            {Array.from({ length: 6 }).map((_, idx) => (
              <tr key={idx} className="animate-pulse">
                <td className="px-4 py-3.5">
                  <div className="h-3.5 w-5 rounded bg-slate-200/70 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5 space-y-1.5">
                  <div className="h-3.5 w-32 rounded bg-slate-200/80 dark:bg-slate-800" />
                  <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-5 w-28 rounded-md bg-slate-100 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-3.5 w-16 rounded bg-slate-100 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-3.5 w-20 rounded bg-slate-100 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-3.5 w-36 rounded bg-slate-100 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-3.5 w-24 ml-auto rounded bg-slate-200/80 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-7 w-40 mx-auto rounded-lg bg-slate-100 dark:bg-slate-800" />
                </td>
                <td className="px-4 py-3.5">
                  <div className="h-7 w-7 ml-auto rounded-lg bg-slate-100 dark:bg-slate-800" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function NasabahTable({
  data = [],
  loading = false,
  isFetching = false,
  page = 1,
  pagination = { limit: 10, total: 0, totalPages: 1 },
  actionLoading = null,
  onPageChange,
  onSetor,
  onTarik,
  onDetail,
  onEdit,
  onResetPin,
  onUnblock,
}) {
  const safeData = Array.isArray(data) ? data : [];
  const limit = Number(pagination?.limit) || 10;
  const total = Number(pagination?.total) || 0;
  const totalPages = Math.max(
    1,
    Number(pagination?.totalPages) || Math.ceil(total / limit) || 1
  );

  if (loading) {
    return <TableSkeleton />;
  }

  if (safeData.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs p-4 md:p-5">
        <div className="py-14 flex flex-col items-center justify-center text-center">
          <div className="w-11 h-11 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center mb-3">
            <Inbox className="w-5 h-5 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
            Belum ada data nasabah ditemukan
          </p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            Data nasabah yang terdaftar atau sesuai dengan kriteria filter pencarian akan muncul di tabel ini.
          </p>
        </div>
      </div>
    );
  }

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-opacity ${
        isFetching ? "opacity-75" : "opacity-100"
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
              {[
                { label: "No", align: "text-left w-12" },
                { label: "Nasabah", align: "text-left" },
                { label: "NIK", align: "text-left" },
                { label: "Gender", align: "text-left" },
                { label: "Desa", align: "text-left" },
                { label: "Alamat", align: "text-left" },
                { label: "Saldo Aktif", align: "text-right" },
                { label: "Transaksi", align: "text-center" },
                { label: "Aksi", align: "text-right w-16" },
              ].map((col) => (
                <th
                  key={col.label}
                  className={`px-4 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${col.align}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/80">
            {safeData.map((n, idx) => {
              const isRowLoading = actionLoading === n.id_user;

              return (
                <tr
                  key={n.id_user}
                  className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* No */}
                  <td className="px-4 py-3 text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {startItem + idx}
                  </td>

                  {/* Nasabah */}
                  <td className="px-4 py-3 min-w-[175px]">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {n.nama_lengkap}
                      </span>
                      {n.is_blocked && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-red-200/90 bg-red-50 text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-400 text-[10px] font-medium whitespace-nowrap">
                          <ShieldAlert className="w-2.5 h-2.5" />
                          Diblokir
                        </span>
                      )}
                    </div>
                    {n.nickname && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        @{n.nickname}
                      </p>
                    )}
                  </td>

                  {/* NIK */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    {n.nik ? (
                      <span className="inline-block text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 px-2 py-0.5 rounded-md">
                        {n.nik}
                      </span>
                    ) : (
                      <span className="text-[12px] text-slate-400">-</span>
                    )}
                  </td>

                  {/* Gender */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <GenderText value={n.jenis_kelamin} />
                  </td>

                  {/* Desa */}
                  <td className="px-4 py-3 text-[12px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {n.desa || <span className="text-slate-400">-</span>}
                  </td>

                  {/* Alamat */}
                  <td className="px-4 py-3">
                    <div className="max-w-[200px]">
                      <p
                        className="text-[12px] text-slate-600 dark:text-slate-400 truncate"
                        title={n.alamat || "Tidak ada alamat"}
                      >
                        {n.alamat || "-"}
                      </p>
                    </div>
                  </td>

                  {/* Saldo Aktif (#0284c7 / Sky 600) */}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="text-[13px] font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                      {formatRp(n.total_saldo)}
                    </span>
                  </td>

                  {/* Transaksi: Segmented Pill (Setor | Tarik | Detail) */}
                  <td className="px-4 py-3 whitespace-nowrap text-center">
                    <div className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs divide-x divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onSetor?.(n.id_user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                      >
                        <ArrowDownLeft className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Setor</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onTarik?.(n.id_user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                      >
                        <ArrowUpRight className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>Tarik</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDetail?.(n.id_user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>Detail</span>
                      </button>
                    </div>
                  </td>

                  {/* Aksi: Hanya Pengaturan (Edit, Reset PIN, Buka Blokir) */}
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <RowActionMenu
                      nasabah={n}
                      isRowLoading={isRowLoading}
                      onEdit={onEdit}
                      onResetPin={onResetPin}
                      onUnblock={onUnblock}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer (Sliding Window 1-6 -> 6-11 -> 11-16) */}
      <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Menampilkan{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {startItem}-{endItem}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {total.toLocaleString("id-ID")}
          </span>{" "}
          nasabah{" "}
          <span className="text-slate-400 dark:text-slate-500">
            (Hal. {page} dari {totalPages.toLocaleString("id-ID")})
          </span>
        </p>

        <div className="flex items-center gap-1 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => onPageChange?.((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || isFetching}
            aria-label="Halaman sebelumnya"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {(() => {
            const WINDOW_STEP = 5;
            const windowIndex = Math.max(
              0,
              Math.floor((page - 1) / WINDOW_STEP)
            );
            const startPage = windowIndex * WINDOW_STEP + 1;
            const endPage = Math.min(totalPages, startPage + WINDOW_STEP);

            const pages = [];
            for (let i = startPage; i <= endPage; i++) {
              pages.push(i);
            }

            return pages.map((item) => {
              const isActive = item === page;
              return (
                <button
                  key={item}
                  type="button"
                  disabled={isFetching}
                  onClick={() => onPageChange?.(item)}
                  className={`min-w-[28px] h-7 px-2 rounded-lg text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                    isActive
                      ? "bg-emerald-600 text-white border border-emerald-600 shadow-2xs"
                      : "border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  }`}
                >
                  {item}
                </button>
              );
            });
          })()}

          <button
            type="button"
            onClick={() => onPageChange?.((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || isFetching}
            aria-label="Halaman berikutnya"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-2xs cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
