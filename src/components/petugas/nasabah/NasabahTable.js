"use client";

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
} from "lucide-react";

const formatRp = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(n || 0);

// ── Tombol Transaksi (Compact SaaS Outline) ───────────────────────────────
function TransaksiButton({ onClick, icon: Icon, label, variant = "neutral" }) {
  const variants = {
    emerald:
      "border-emerald-200/90 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/80 hover:border-emerald-300 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20",
    amber:
      "border-amber-200/90 bg-amber-50/70 text-amber-700 hover:bg-amber-100/80 hover:border-amber-300 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20",
    sky:
      "border-sky-200/90 bg-sky-50/70 text-sky-700 hover:bg-sky-100/80 hover:border-sky-300 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-400 dark:hover:bg-sky-500/20",
    neutral:
      "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors active:scale-[0.98] whitespace-nowrap cursor-pointer ${variants[variant]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </button>
  );
}

// ── Gender Badge (Subtle Pill) ────────────────────────────────────────────
function GenderBadge({ value }) {
  if (!value) {
    return <span className="text-[12px] text-slate-400">—</span>;
  }

  const isLaki = value === "LAKI_LAKI";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${
        isLaki
          ? "border-sky-200/80 bg-sky-50/80 text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-400"
          : "border-indigo-200/80 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400"
      }`}
    >
      {isLaki ? "Laki-laki" : "Perempuan"}
    </span>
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
              {["No", "Nasabah", "NIK", "Gender", "Desa", "Alamat", "Saldo", "Transaksi", "Aksi"].map(
                (h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tracking-wide whitespace-nowrap ${
                      i === 6 ? "text-right" : i >= 7 ? "text-center" : ""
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
                  <div className="h-5 w-16 rounded-md bg-slate-100 dark:bg-slate-800" />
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
                  <div className="flex justify-center gap-1.5">
                    <div className="h-6 w-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
                    <div className="h-6 w-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
                    <div className="h-6 w-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex justify-center gap-1.5">
                    <div className="h-6 w-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
                    <div className="h-6 w-12 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  </div>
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
  const totalPages = pagination?.totalPages || 1;
  const limit = pagination?.limit || 10;
  const total = pagination?.total || 0;

  if (loading) {
    return <TableSkeleton />;
  }

  if (data.length === 0) {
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
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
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
                { label: "Pengaturan", align: "text-center" },
              ].map((col) => (
                <th
                  key={col.label}
                  className={`px-4 py-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tracking-wide whitespace-nowrap ${col.align}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/80">
            {data.map((n, idx) => {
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
                  <td className="px-4 py-3 min-w-[170px]">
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
                      <span className="text-[12px] text-slate-400">—</span>
                    )}
                  </td>

                  {/* Gender */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <GenderBadge value={n.jenis_kelamin} />
                  </td>

                  {/* Desa */}
                  <td className="px-4 py-3 text-[12px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {n.desa || <span className="text-slate-400">—</span>}
                  </td>

                  {/* Alamat */}
                  <td className="px-4 py-3">
                    <div className="max-w-[210px]">
                      <p
                        className="text-[12px] text-slate-600 dark:text-slate-400 truncate"
                        title={n.alamat || "Tidak ada alamat"}
                      >
                        {n.alamat || "—"}
                      </p>
                    </div>
                  </td>

                  {/* Saldo Aktif (#0284c7 / Sky 600 sesuai standar keuangan) */}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="text-[13px] font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                      {formatRp(n.total_saldo)}
                    </span>
                  </td>

                  {/* Transaksi */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      <TransaksiButton
                        onClick={() => onSetor(n.id_user)}
                        icon={ArrowDownLeft}
                        label="Setor"
                        variant="emerald"
                      />
                      <TransaksiButton
                        onClick={() => onTarik(n.id_user)}
                        icon={ArrowUpRight}
                        label="Tarik"
                        variant="amber"
                      />
                      <TransaksiButton
                        onClick={() => onDetail(n.id_user)}
                        icon={Eye}
                        label="Detail"
                        variant="sky"
                      />
                    </div>
                  </td>

                  {/* Pengaturan / Aksi */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(n)}
                        title="Edit Data Nasabah"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onResetPin(n.id_user, n.nama_lengkap)}
                        disabled={isRowLoading}
                        title="Reset PIN Nasabah"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                      >
                        <KeyRound
                          className={`w-3 h-3 text-slate-500 dark:text-slate-400 ${
                            isRowLoading ? "animate-pulse" : ""
                          }`}
                        />
                        <span>Reset PIN</span>
                      </button>

                      {n.is_blocked && (
                        <button
                          type="button"
                          onClick={() => onUnblock(n.id_user, n.nama_lengkap)}
                          disabled={isRowLoading}
                          title="Buka Blokir Akun"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200/90 dark:border-emerald-500/25 bg-emerald-50/80 dark:bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                        >
                          <LockOpen className="w-3 h-3" />
                          <span>Buka Blokir</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
          Menampilkan{" "}
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {startItem}–{endItem}
          </span>{" "}
          dari{" "}
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {total}
          </span>{" "}
          nasabah
        </p>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => onPageChange((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            aria-label="Halaman sebelumnya"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <span className="text-[12px] font-medium text-slate-600 dark:text-slate-300 tabular-nums px-2">
            Halaman {page} dari {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            aria-label="Halaman berikutnya"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}