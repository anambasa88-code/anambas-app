"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TrendingUp, Scale, Banknote, ArrowLeftRight } from "lucide-react";

const formatNumberId = (value, decimals = 0) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value) || 0);

const formatRupiahShort = (val) => {
  const num = Number(val) || 0;
  if (num >= 1_000_000_000) return `Rp ${(num / 1_000_000_000).toFixed(1)}M`;
  if (num >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(1)}jt`;
  if (num >= 1_000) return `Rp ${(num / 1_000).toFixed(0)}rb`;
  return `Rp ${num}`;
};

const formatRupiahFull = (val) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(val) || 0);

const formatPeriodeLabel = (isoDate, granularity, isFull = false) => {
  if (!isoDate) return "-";
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);

  if (granularity === "month") {
    return date.toLocaleDateString("id-ID", {
      month: isFull ? "long" : "short",
      year: "numeric",
    });
  }
  if (granularity === "week") {
    const label = date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
    return isFull ? `Pekan ${label} ${y}` : label;
  }
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: isFull ? "long" : "short",
    ...(isFull && { year: "numeric" }),
  });
};

// Custom Tooltip bergaya shadcn/ui
function CustomSaaSTooltip({ active, payload, label, granularity, metric }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 py-2.5 shadow-lg text-[12px] min-w-[180px]">
      <p className="font-semibold text-slate-800 dark:text-slate-100 pb-1.5 mb-1.5 border-b border-slate-100 dark:border-slate-800">
        {formatPeriodeLabel(label, granularity, true)}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry) => {
          let formattedVal = "";
          if (metric === "kg") {
            formattedVal = `${formatNumberId(entry.value, 2)} kg`;
          } else {
            formattedVal = formatRupiahFull(entry.value);
          }

          return (
            <div
              key={entry.dataKey}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}</span>
              </div>
              <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function TrendChart({
  trendData = [],
  granularity = "day",
  onGranularityChange,
  loading = false,
}) {
  const [metric, setMetric] = useState("kg"); // "kg" | "rp" | "cashflow"

  const METRIC_TABS = [
    { id: "kg", label: "Volume Sampah", icon: Scale },
    { id: "rp", label: "Nilai Setoran", icon: Banknote },
    { id: "cashflow", label: "Setor vs Tarik", icon: ArrowLeftRight },
  ];

  const GRANULARITY_TABS = [
    { id: "day", label: "Per Hari" },
    { id: "week", label: "Per Pekan" },
    { id: "month", label: "Per Bulan" },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Tren Aktivitas & Pertumbuhan
          </h2>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
            Visualisasi pergerakan volume sampah dan transaksi berdasarkan periode waktu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Switcher */}
          <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 rounded-lg">
            {METRIC_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = metric === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMetric(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-all ${
                    isActive
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold shadow-2xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Granularity Switcher (Per Hari / Pekan / Bulan) */}
          <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 rounded-lg">
            {GRANULARITY_TABS.map((g) => {
              const isActive = granularity === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={loading}
                  onClick={() => onGranularityChange?.(g.id)}
                  className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-all ${
                    isActive
                      ? "bg-emerald-600 text-white font-semibold shadow-2xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-[270px] w-full pt-1">
        {trendData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <TrendingUp className="w-7 h-7 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
              Belum ada data grafik pada periode ini
            </p>
            <p className="text-[11.5px] text-slate-400 mt-0.5">
              Ubah rentang tanggal atau pilih skala waktu lain untuk melihat tren
            </p>
          </div>
        ) : metric === "cashflow" ? (
          /* Bar Chart Perbandingan Setor vs Tarik */
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={trendData}
              margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
                opacity={0.6}
              />
              <XAxis
                dataKey="periode"
                tickFormatter={(v) => formatPeriodeLabel(v, granularity, false)}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                tickFormatter={formatRupiahShort}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                width={68}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                content={
                  <CustomSaaSTooltip
                    granularity={granularity}
                    metric={metric}
                  />
                }
              />
              <Bar
                dataKey="total_rp"
                name="Nilai Setor"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="total_tarik_rp"
                name="Penarikan"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          /* Area Chart Gradien Halus untuk Berat (Kg) atau Rupiah (Rp) */
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={trendData}
              margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
            >
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={metric === "kg" ? "#10b981" : "#8b5cf6"}
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor={metric === "kg" ? "#10b981" : "#8b5cf6"}
                    stopOpacity={0.0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
                opacity={0.6}
              />
              <XAxis
                dataKey="periode"
                tickFormatter={(v) => formatPeriodeLabel(v, granularity, false)}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                tickFormatter={(v) =>
                  metric === "kg"
                    ? `${formatNumberId(v, 0)} kg`
                    : formatRupiahShort(v)
                }
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                width={68}
              />
              <Tooltip
                content={
                  <CustomSaaSTooltip
                    granularity={granularity}
                    metric={metric}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey={metric === "kg" ? "total_kg" : "total_rp"}
                name={metric === "kg" ? "Berat Sampah" : "Nilai Setoran"}
                stroke={metric === "kg" ? "#10b981" : "#8b5cf6"}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#trendGradient)"
                activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}