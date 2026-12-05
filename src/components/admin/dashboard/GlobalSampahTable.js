"use client";

import {
  LayoutGrid,
  Recycle,
  FileText,
  Wrench,
  Package,
  Layers,
  Inbox,
} from "lucide-react";

const formatNumberId = (value, decimals = 0) => {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value) || 0);
};

const CATEGORIES = [
  { value: "SEMUA", label: "Semua", icon: LayoutGrid },
  { value: "PLASTIK", label: "Plastik", icon: Recycle },
  { value: "KERTAS", label: "Kertas", icon: FileText },
  { value: "LOGAM", label: "Logam", icon: Wrench },
  { value: "CAMPURAN", label: "Campuran", icon: Package },
  { value: "LAINNYA", label: "Lainnya", icon: Layers },
];

const TAB_ACTIVE_STYLE = {
  SEMUA:
    "bg-slate-900 text-white ring-1 ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white",
  PLASTIK:
    "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-950/60 dark:text-sky-400 dark:ring-sky-800",
  KERTAS:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-400 dark:ring-emerald-800",
  LOGAM:
    "bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
  CAMPURAN:
    "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-400 dark:ring-indigo-800",
  LAINNYA:
    "bg-slate-100/80 text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-800/80 dark:text-slate-400 dark:ring-slate-700",
};

const CATEGORY_STYLE = {
  PLASTIK: {
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/60 dark:bg-sky-950/50 dark:text-sky-400 dark:border-sky-800/50",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
    icon: Recycle,
  },
  KERTAS: {
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/60 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/50",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
    icon: FileText,
  },
  LOGAM: {
    badge:
      "bg-slate-100 text-slate-700 border-slate-300/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    dot: "bg-slate-600",
    bar: "bg-slate-600",
    icon: Wrench,
  },
  CAMPURAN: {
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/60 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-800/50",
    dot: "bg-indigo-500",
    bar: "bg-indigo-500",
    icon: Package,
  },
  LAINNYA: {
    badge:
      "bg-slate-50 text-slate-600 border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700/70",
    dot: "bg-slate-400",
    bar: "bg-slate-400",
    icon: Layers,
  },
};

export default function GlobalSampahTable({
  filteredGlobalSampah,
  activeTab,
  setActiveTab,
}) {
  const safeData = Array.isArray(filteredGlobalSampah)
    ? filteredGlobalSampah
    : [];

  const filtered = safeData
    .filter(
      (item) =>
        activeTab === "SEMUA" ||
        (item.kategori_utama || "LAINNYA") === activeTab
    )
    .sort((a, b) => Number(b.total_berat || 0) - Number(a.total_berat || 0));

  const totalBerat = filtered.reduce(
    (sum, i) => sum + Number(i.total_berat || 0),
    0
  );
  const totalTransaksi = filtered.reduce(
    (sum, i) => sum + Number(i.total_transaksi || 0),
    0
  );
  const maxBerat = Number(filtered[0]?.total_berat) || 1;

  return (
    <div className="space-y-3.5">
      {/* Toolbar: Category Filter + Ringkasan Cepat */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeTab === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setActiveTab(cat.value)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all ${
                  isActive
                    ? `${TAB_ACTIVE_STYLE[cat.value]} font-semibold shadow-2xs`
                    : "bg-slate-50/80 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border border-slate-200/70 dark:border-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {filtered.length > 0 && (
          <div className="flex items-center gap-3 text-[12px] bg-slate-50/80 dark:bg-slate-800/40 px-3 py-1.5 rounded-lg border border-slate-200/70 dark:border-slate-800 w-fit">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Berat:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatNumberId(totalBerat, 2)} kg
              </span>
            </div>
            <span className="text-slate-200 dark:text-slate-700">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Transaksi:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {formatNumberId(totalTransaksi, 0)}x
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200/70 dark:border-slate-800">
                <th className="px-4 py-2.5 text-left w-12">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    No
                  </span>
                </th>
                <th className="px-4 py-2.5 text-left">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Nama Sampah
                  </span>
                </th>
                <th className="px-4 py-2.5 text-center">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Kategori
                  </span>
                </th>
                <th className="px-4 py-2.5 text-right">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total Berat
                  </span>
                </th>
                <th className="px-4 py-2.5 text-right">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Transaksi
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-14 text-center">
                    <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mx-auto mb-2.5">
                      <Inbox className="w-5 h-5 text-slate-400" />
                    </div>
                    <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                      Data tidak ditemukan
                    </p>
                    <p className="text-[11.5px] text-slate-400 mt-0.5">
                      Coba ubah filter kategori atau periode waktu
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const kategoriKey = item.kategori_utama || "LAINNYA";
                  const style =
                    CATEGORY_STYLE[kategoriKey] || CATEGORY_STYLE.LAINNYA;
                  const BadgeIcon = style.icon;
                  const beratVal = Number(item.total_berat) || 0;
                  const percentage = Math.min(
                    100,
                    Math.max(4, (beratVal / maxBerat) * 100)
                  );

                  return (
                    <tr
                      key={item.barang_id || idx}
                      className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <span className="text-[12px] font-medium text-slate-400 tabular-nums">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`}
                          />
                          <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate">
                            {item.nama_sampah}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border ${style.badge}`}
                        >
                          <BadgeIcon className="w-2.5 h-2.5" />
                          {kategoriKey}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          <div className="hidden sm:block w-16 bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-[12.5px] font-semibold text-slate-800 dark:text-slate-100 tabular-nums min-w-[76px]">
                            {formatNumberId(beratVal, 2)}{" "}
                            <span className="text-[11px] font-normal text-slate-400">
                              kg
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatNumberId(item.total_transaksi, 0)}x
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        {filtered.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
              <span className="text-slate-500 dark:text-slate-400">
                Menampilkan{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {filtered.length}
                </span>{" "}
                jenis sampah
              </span>
              <div className="flex items-center gap-4">
                <span className="text-slate-500 dark:text-slate-400">
                  Total Berat:{" "}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatNumberId(totalBerat, 2)} kg
                  </span>
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Total Transaksi:{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {formatNumberId(totalTransaksi, 0)}x
                  </span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}