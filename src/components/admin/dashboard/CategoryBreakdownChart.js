"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { PieChart as PieIcon } from "lucide-react";

const formatNumberId = (value, decimals = 2) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value) || 0);

const CATEGORY_META = [
  { key: "PLASTIK", label: "Plastik", color: "#3b82f6", bg: "bg-blue-500" },
  { key: "LOGAM", label: "Logam", color: "#64748b", bg: "bg-slate-500" },
  { key: "KERTAS", label: "Kertas", color: "#f59e0b", bg: "bg-amber-500" },
  { key: "LAINNYA", label: "Lainnya", color: "#f97316", bg: "bg-orange-500" },
  { key: "CAMPURAN", label: "Campuran", color: "#8b5cf6", bg: "bg-purple-500" },
];

function CustomPieTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-2 shadow-lg text-[12px]">
      <div className="flex items-center gap-2">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="font-semibold text-slate-800 dark:text-white">
          {item.label}
        </span>
      </div>
      <p className="text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
        <span className="font-bold text-slate-900 dark:text-white">
          {formatNumberId(item.value, 2)} kg
        </span>{" "}
        ({item.percent}%)
      </p>
    </div>
  );
}

export default function CategoryBreakdownChart({ perKategori = {} }) {
  const totalKg = CATEGORY_META.reduce(
    (sum, cat) => sum + (Number(perKategori?.[cat.key]) || 0),
    0
  );

  const chartData = CATEGORY_META.map((cat) => {
    const val = Number(perKategori?.[cat.key]) || 0;
    const percent = totalKg > 0 ? ((val / totalKg) * 100).toFixed(1) : "0.0";
    return {
      ...cat,
      value: val,
      percent,
    };
  }).sort((a, b) => b.value - a.value);

  const activeData = chartData.filter((d) => d.value > 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs flex flex-col justify-between h-full">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <PieIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          Komposisi Kategori Sampah
        </h2>
        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
          Proporsi berat per jenis material utama
        </p>
      </div>

      {/* Donut Chart dengan Angka Total di Tengah */}
      <div className="relative h-[190px] w-full my-2 flex items-center justify-center">
        {activeData.length === 0 ? (
          <p className="text-[12px] text-slate-400">Belum ada data kategori</p>
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeData}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={80}
                  paddingAngle={3}
                  stroke="none"
                >
                  {activeData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Total
              </span>
              <span className="text-[15px] font-bold text-slate-900 dark:text-white tabular-nums">
                {formatNumberId(totalKg, 1)}
              </span>
              <span className="text-[10px] text-slate-400">kg</span>
            </div>
          </>
        )}
      </div>

      {/* Legend & Bar List */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        {chartData.map((item) => (
          <div key={item.key} className="space-y-1">
            <div className="flex items-center justify-between text-[12px]">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${item.bg}`} />
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {item.label}
                </span>
              </div>
              <div className="tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatNumberId(item.value, 1)} kg
                </span>
                <span className="text-[11px] text-slate-400 ml-1.5">
                  ({item.percent}%)
                </span>
              </div>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${item.bg}`}
                style={{ width: `${item.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}