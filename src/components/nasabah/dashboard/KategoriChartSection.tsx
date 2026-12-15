"use client";

import Link from "next/link";
import { BarChart3, PackageOpen, ArrowUpRight } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import type {
  KategoriChartEntry,
  KategoriChartSectionProps,
} from "@/types/nasabah-dashboard";

export default function KategoriChartSection({
  kategoriEntries = [],
  formatKg,
}: KategoriChartSectionProps) {
  const safeList = Array.isArray(kategoriEntries) ? kategoriEntries : [];
  const top3Kategori = safeList.slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Vertical Bar Chart Full-Width dalam Card */}
      <div className="lg:col-span-2 p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-900 dark:text-white">
              Distribusi Berat per Kategori Sampah
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Perbandingan berat terkumpul (kg) berdasarkan jenis sampah
            </p>
          </div>
          <span className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-500 dark:text-slate-400">
            <BarChart3 className="w-4 h-4" />
          </span>
        </div>

        {safeList.length === 0 ? (
          <div className="h-[240px] rounded-lg border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center p-6">
            <PackageOpen className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
            <p className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
              Belum ada data berat kategori
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs">
              Grafik distribusi akan muncul otomatis setelah Anda melakukan setoran sampah pertama.
            </p>
          </div>
        ) : (
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={safeList}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.18)"
                />
                <XAxis
                  dataKey="kategori"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={{ stroke: "rgba(148, 163, 184, 0.25)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kg"
                />
                <Tooltip
                  cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as KategoriChartEntry;
                    return (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-sm text-[12px]">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {item.kategori}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                          Berat:{" "}
                          <span className="font-semibold">
                            {formatKg(item.berat)}
                          </span>
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                          Kontribusi: {item.persentase.toFixed(1)}%
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="berat" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {safeList.map((entry) => (
                    <Cell key={entry.kategori} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Peringkat Kontribusi Top 3 Kategori */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="mb-4">
            <h2 className="text-[14px] font-semibold text-slate-900 dark:text-white">
              Peringkat Kontribusi
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              3 kategori dengan berat terkumpul tertinggi
            </p>
          </div>

          {top3Kategori.length === 0 ? (
            <div className="h-[240px] rounded-lg border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center p-6">
              <PackageOpen className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-2" />
              <p className="text-[12px] font-medium text-slate-700 dark:text-slate-300">
                Belum ada kategori tercatat
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Peringkat kategori akan tampil setelah setoran diproses.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {top3Kategori.map((item, idx) => (
                <div
                  key={item.kategori}
                  className="p-3 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.fill }}
                      />
                      <span className="text-[12px] font-semibold text-slate-900 dark:text-white truncate">
                        {item.kategori}
                      </span>
                    </div>
                    <span className="text-[12px] font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                      {formatKg(item.berat)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.max(0, item.persentase))}%`,
                          backgroundColor: item.fill,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums w-11 text-right">
                      {item.persentase.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Total {safeList.length} kategori aktif
          </span>
          <Link
            href="/dashboard/nasabah/riwayat"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <span>Detail mutasi</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
