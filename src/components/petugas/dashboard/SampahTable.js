"use client";

import { useMemo } from "react";
import {
  LayoutGrid,
  Recycle,
  FileText,
  Wrench,
  Package,
  Layers,
  Inbox,
} from "lucide-react";

const CATEGORIES = [
  { value: "SEMUA", label: "Semua", icon: LayoutGrid },
  { value: "PLASTIK", label: "Plastik", icon: Recycle },
  { value: "KERTAS", label: "Kertas", icon: FileText },
  { value: "LOGAM", label: "Logam", icon: Wrench },
  { value: "CAMPURAN", label: "Campuran", icon: Package },
  { value: "LAINNYA", label: "Lainnya", icon: Layers },
];

// Palet Cool-Eco Analogous + Neutral Slate (sesuai standar Frontend Anambas)
const CATEGORY_STYLE = {
  PLASTIK: {
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-400 dark:border-sky-800/60",
    bar: "bg-sky-500",
    icon: Recycle,
  },
  KERTAS: {
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/60",
    bar: "bg-emerald-500",
    icon: FileText,
  },
  LOGAM: {
    badge:
      "bg-slate-100 text-slate-700 border-slate-200/90 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    bar: "bg-slate-600 dark:bg-slate-400",
    icon: Wrench,
  },
  CAMPURAN: {
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-800/60",
    bar: "bg-indigo-500",
    icon: Package,
  },
  LAINNYA: {
    badge:
      "bg-slate-50 text-slate-600 border-slate-200/80 dark:bg-slate-800/70 dark:text-slate-400 dark:border-slate-700/80",
    bar: "bg-slate-400",
    icon: Layers,
  },
};

export default function SampahTable({ data, activeTab = "SEMUA", setActiveTab }) {
  const safeData = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  // Hitung jumlah jenis sampah per kategori dalam satu kali iterasi
  const categoryCounts = useMemo(() => {
    const counts = {
      SEMUA: safeData.length,
      PLASTIK: 0,
      KERTAS: 0,
      LOGAM: 0,
      CAMPURAN: 0,
      LAINNYA: 0,
    };
    safeData.forEach((item) => {
      const kat = item?.kategori_utama || "LAINNYA";
      counts[kat] = (counts[kat] || 0) + 1;
    });
    return counts;
  }, [safeData]);

  // Filter & urutkan berdasarkan berat terbesar
  const filtered = useMemo(() => {
    return safeData
      .filter(
        (item) =>
          activeTab === "SEMUA" ||
          (item?.kategori_utama || "LAINNYA") === activeTab
      )
      .sort((a, b) => Number(b?.total_berat || 0) - Number(a?.total_berat || 0));
  }, [safeData, activeTab]);

  const { totalBerat, totalTransaksi, maxBerat } = useMemo(() => {
    const berat = filtered.reduce(
      (sum, i) => sum + (Number(i?.total_berat) || 0),
      0
    );
    const trx = filtered.reduce(
      (sum, i) => sum + (Number(i?.total_transaksi) || 0),
      0
    );
    const max = Number(filtered[0]?.total_berat) || 0;
    return { totalBerat: berat, totalTransaksi: trx, maxBerat: max };
  }, [filtered]);

  return (
    <div className="space-y-4">
      {/* Toolbar: Segmented Filter Tabs + Ringkasan Cepat */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Filter kategori sampah"
          className="inline-flex items-center gap-1 overflow-x-auto no-scrollbar bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 p-1 rounded-xl"
        >
          {CATEGORIES.map(({ value, label, icon: Icon }) => {
            const isActive = activeTab === value;
            const count = categoryCounts[value] ?? 0;

            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(value)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                    : "text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                />
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                      : "bg-slate-200/80 text-slate-600 dark:bg-slate-700/80 dark:text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ringkasan Cepat Kategori Aktif */}
        {filtered.length > 0 && (
          <div className="flex items-center gap-4 px-3 py-1.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-[11.5px] tabular-nums self-start lg:self-auto">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400">
                Berat Terkumpul:
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {totalBerat.toFixed(2)} kg
              </span>
            </div>
            <span className="h-3.5 w-px bg-slate-200 dark:bg-slate-700" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400">
                Transaksi:
              </span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {totalTransaksi.toLocaleString("id-ID")}x
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Table Surface */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800">
                <th className="px-4 py-3 text-center text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-12">
                  No
                </th>
                <th className="px-4 py-3 text-left text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider min-w-[210px]">
                  Jenis Sampah & Kontribusi
                </th>
                <th className="px-4 py-3 text-center text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-32">
                  Kategori
                </th>
                <th className="px-4 py-3 text-right text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">
                  Berat Terkumpul
                </th>
                <th className="px-4 py-3 text-right text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">
                  Frekuensi
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 px-4 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 max-w-xs mx-auto">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center">
                        <Inbox className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                      </div>
                      <p className="text-[12.5px] font-semibold text-slate-700 dark:text-slate-200">
                        Belum ada data sampah
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        Tidak ditemukan catatan setoran untuk kategori{" "}
                        <span className="font-medium lowercase">{activeTab}</span>{" "}
                        pada periode yang dipilih.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const kategori = item?.kategori_utama || "LAINNYA";
                  const style =
                    CATEGORY_STYLE[kategori] || CATEGORY_STYLE.LAINNYA;
                  const BadgeIcon = style.icon;

                  const itemBerat = Number(item?.total_berat) || 0;
                  const itemTransaksi = Number(item?.total_transaksi) || 0;

                  const persen =
                    totalBerat > 0
                      ? ((itemBerat / totalBerat) * 100).toFixed(1)
                      : "0.0";
                  const barWidth =
                    maxBerat > 0
                      ? Math.min((itemBerat / maxBerat) * 100, 100).toFixed(1)
                      : "0";

                  const rowKey =
                    item?.barang_id ||
                    item?.id_barang ||
                    `${item?.nama_sampah || "item"}-${idx}`;

                  return (
                    <tr
                      key={rowKey}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 text-center text-[12px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                            {item?.nama_sampah || "-"}
                          </span>
                          <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {persen}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${style.bar} rounded-full transition-all duration-500`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium border ${style.badge}`}
                        >
                          <BadgeIcon className="w-3 h-3 shrink-0" />
                          <span>{kategori}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="text-[13px] font-bold text-slate-900 dark:text-white">
                          {itemBerat.toFixed(2)}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 ml-1">
                          kg
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="text-[12.5px] font-medium text-slate-600 dark:text-slate-300">
                          {itemTransaksi.toLocaleString("id-ID")}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 ml-1">
                          trx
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
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              Menampilkan{" "}
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                {filtered.length}
              </strong>{" "}
              dari {safeData.length} jenis sampah
            </span>
            <span>Peringkat kontribusi diurutkan dari berat terbanyak</span>
          </div>
        )}
      </div>
    </div>
  );
}