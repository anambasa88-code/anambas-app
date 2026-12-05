"use client";

import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
} from "recharts";
import {
  Scale,
  BarChart3,
  UsersRound,
  Waves,
  Info,
  PackageOpen,
} from "lucide-react";

const TIPE_CONFIG = [
  {
    key: "COMMUNITY",
    label: "Community",
    emptyText: "Tidak ada sampah Community",
    desc: "Setoran dari nasabah & komunitas",
    color: "#10b981", // Emerald 500
    icon: UsersRound,
  },
  {
    key: "OCEAN_DEBRIS",
    label: "Ocean Debris",
    emptyText: "Tidak ada sampah Ocean Debris",
    desc: "Sampah pesisir & perairan",
    color: "#0ea5e9", // Sky 500
    icon: Waves,
  },
];

const KATEGORI_CONFIG = [
  { key: "PLASTIK", label: "Plastik", emptyText: "Belum ada data", color: "#0ea5e9" },
  { key: "KERTAS", label: "Kertas", emptyText: "Belum ada data", color: "#10b981" },
  { key: "LOGAM", label: "Logam", emptyText: "Belum ada data", color: "#475569" },
  { key: "CAMPURAN", label: "Campuran", emptyText: "Belum ada data", color: "#6366f1" },
  { key: "LAINNYA", label: "Lainnya", emptyText: "Belum ada data", color: "#94a3b8" },
];

const formatNumberId = (val, decimals = 2) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(val) || 0);

// Custom Bar Shape: Menggambar bar normal jika > 0, dan kotak dashed berlabel jika 0
function CustomAnalyticalBar(props) {
  const { x, y, width, height, fill, payload, background } = props;

  if (!payload || payload.berat > 0) {
    if (height <= 0) return null;
    const r = Math.min(8, height / 2, width / 2);
    return (
      <path
        d={`
          M${x},${y + height}
          L${x},${y + r}
          Q${x},${y} ${x + r},${y}
          L${x + width - r},${y}
          Q${x + width},${y} ${x + width},${y + r}
          L${x + width},${y + height}
          Z
        `}
        fill={fill}
      />
    );
  }

  // Jika berat === 0: gambar slot placeholder setinggi area chart agar tidak kosong melompong
  const trackY = background?.y ?? 20;
  const trackHeight = background?.height ?? Math.max(y - trackY, 120);
  const boxHeight = Math.min(trackHeight, 130);
  const boxY = trackY + (trackHeight - boxHeight);

  return (
    <g>
      <rect
        x={x}
        y={boxY}
        width={width}
        height={boxHeight}
        rx={8}
        ry={8}
        fill="rgba(148, 163, 184, 0.06)"
        stroke="rgba(148, 163, 184, 0.35)"
        strokeWidth={1.2}
        strokeDasharray="4 4"
      />
      <text
        x={x + width / 2}
        y={boxY + boxHeight / 2 - 6}
        textAnchor="middle"
        fill="#64748b"
        fontSize={11.5}
        fontWeight={600}
      >
        0,00 kg (0%)
      </text>
      <text
        x={x + width / 2}
        y={boxY + boxHeight / 2 + 12}
        textAnchor="middle"
        fill="#94a3b8"
        fontSize={10.5}
      >
        {payload.emptyText || "Tidak ada data"}
      </text>
    </g>
  );
}

function CustomChartTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/90 dark:border-slate-700 rounded-xl p-3 shadow-lg text-[12px] min-w-[205px]">
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span className="font-bold text-slate-900 dark:text-white">
            {item.label}
          </span>
        </div>
        {item.isEmpty && (
          <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            0 Kg
          </span>
        )}
      </div>

      {item.isEmpty ? (
        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {item.emptyText} pada periode yang dipilih.
        </p>
      ) : (
        <div className="space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500 dark:text-slate-400">
              Berat Terkumpul
            </span>
            <span className="font-bold text-slate-900 dark:text-white">
              {formatNumberId(item.berat, 2)} kg
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500 dark:text-slate-400">
              Peringkat Kontribusi
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {formatNumberId(item.persen, 1)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TipeSetoranCards({
  per_tipe = {},
  per_kategori = {},
  sampah_terkumpul = [],
  total_kg = 0,
}) {
  const [chartView, setChartView] = useState("TIPE"); // "TIPE" | "KATEGORI"

  const safeTotal = Number(total_kg) || 0;

  // Hitung fallback kategori dari sampah_terkumpul jika per_kategori kosong
  const computedKategori = useMemo(() => {
    const hasPerKategori = Object.values(per_kategori || {}).some(
      (v) => Number(v) > 0
    );
    if (hasPerKategori) return per_kategori;

    return (sampah_terkumpul || []).reduce((acc, item) => {
      const kat = (item.kategori_utama || "LAINNYA").toUpperCase();
      acc[kat] = (acc[kat] || 0) + (Number(item.total_berat) || 0);
      return acc;
    }, {});
  }, [per_kategori, sampah_terkumpul]);

  const tipeChartData = useMemo(() => {
    const totalTipe =
      TIPE_CONFIG.reduce((sum, t) => sum + (Number(per_tipe?.[t.key]) || 0), 0) ||
      safeTotal;

    return TIPE_CONFIG.map((item) => {
      const berat = Number(per_tipe?.[item.key] || 0);
      const persen = totalTipe > 0 ? (berat / totalTipe) * 100 : 0;
      const isEmpty = berat <= 0;
      return {
        ...item,
        berat,
        persen,
        isEmpty,
        // Label atas hanya untuk bar yang ada nilainya (yang 0 sudah punya teks di dalam kotak dashed)
        barLabel: isEmpty ? "" : `${formatNumberId(persen, 1)}%`,
      };
    });
  }, [per_tipe, safeTotal]);

  const kategoriChartData = useMemo(() => {
    const totalKat =
      KATEGORI_CONFIG.reduce(
        (sum, k) => sum + (Number(computedKategori?.[k.key]) || 0),
        0
      ) || safeTotal;

    return KATEGORI_CONFIG.map((item) => {
      const berat = Number(computedKategori?.[item.key] || 0);
      const persen = totalKat > 0 ? (berat / totalKat) * 100 : 0;
      const isEmpty = berat <= 0;
      return {
        ...item,
        berat,
        persen,
        isEmpty,
        barLabel: isEmpty ? "" : `${formatNumberId(persen, 1)}%`,
      };
    }).sort((a, b) => b.berat - a.berat);
  }, [computedKategori, safeTotal]);

  const activeData = chartView === "TIPE" ? tipeChartData : kategoriChartData;
  const emptyItems = activeData.filter((item) => item.isEmpty);
  const isAllEmpty = activeData.every((item) => item.isEmpty);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs space-y-4">
      {/* Header & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Analitik Distribusi Berat Terkumpul
          </h2>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
            Perbandingan kontribusi berat berdasarkan sumber setoran dan kategori
            material
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Control SaaS */}
          <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 rounded-lg">
            <button
              type="button"
              onClick={() => setChartView("TIPE")}
              className={`px-3 py-1 text-[11.5px] font-semibold rounded-md transition-all ${
                chartView === "TIPE"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
            >
              Sumber Setoran
            </button>
            <button
              type="button"
              onClick={() => setChartView("KATEGORI")}
              className={`px-3 py-1 text-[11.5px] font-semibold rounded-md transition-all ${
                chartView === "KATEGORI"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
            >
              Kategori Sampah
            </button>
          </div>

          {/* Total Pill */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
            <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-[11.5px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
              {formatNumberId(safeTotal, 2)} kg
            </span>
          </div>
        </div>
      </div>

      {/* Info Notice Banner jika ada kategori/sumber yang masih 0 */}
      {!isAllEmpty && emptyItems.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 text-[11.5px] text-slate-600 dark:text-slate-300">
          <Info className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>
            Tidak ada catatan sampah{" "}
            <strong className="font-semibold text-slate-800 dark:text-white">
              {emptyItems.map((i) => i.label).join(", ")}
            </strong>{" "}
            yang masuk pada periode ini.
          </span>
        </div>
      )}

      {/* Kondisi 1: Semua data 0 */}
      {isAllEmpty ? (
        <div className="h-[250px] flex flex-col items-center justify-center text-center px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2.5">
            <PackageOpen className="w-5 h-5 text-slate-400" />
          </div>
          <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
            Belum Ada Data Berat Terkumpul
          </p>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 max-w-sm mt-1">
            Grafik distribusi{" "}
            {chartView === "TIPE" ? "sumber setoran" : "kategori sampah"} akan
            otomatis muncul setelah transaksi setoran dicatat.
          </p>
        </div>
      ) : (
        /* Kondisi 2: Vertical Bar Chart dengan Custom Placeholder Slot untuk bar 0 kg */
        <div className="w-full h-[275px] pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={activeData}
              margin={{ top: 24, right: 16, left: 0, bottom: 4 }}
              barCategoryGap={chartView === "TIPE" ? "26%" : "20%"}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.18)"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 12, fontWeight: 500 }}
                dy={6}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickFormatter={(val) => `${val} kg`}
                width={56}
              />
              <Tooltip
                content={<CustomChartTooltip />}
                cursor={{ fill: "rgba(148, 163, 184, 0.06)", radius: 8 }}
              />
              <Bar
                dataKey="berat"
                shape={<CustomAnalyticalBar />}
                maxBarSize={chartView === "TIPE" ? 190 : 120}
                background={{ fill: "transparent" }}
              >
                {activeData.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
                <LabelList
                  dataKey="barLabel"
                  position="top"
                  fill="#64748b"
                  fontSize={11}
                  fontWeight={600}
                  offset={8}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Footer Metrics Summary */}
      <div
        className={`grid gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 ${
          chartView === "TIPE"
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        }`}
      >
        {activeData.map((item) => {
          const IconComponent = item.icon;
          return (
            <div
              key={item.key}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg border transition-colors ${
                item.isEmpty
                  ? "bg-slate-50/40 dark:bg-slate-900/40 border-dashed border-slate-200/80 dark:border-slate-800"
                  : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    item.isEmpty ? "opacity-40" : ""
                  }`}
                  style={{ backgroundColor: item.color }}
                />
                {IconComponent && (
                  <IconComponent className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <div className="truncate">
                  <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {item.label}
                  </p>
                  {item.desc && (
                    <p className="text-[10.5px] text-slate-400 truncate hidden md:block">
                      {item.desc}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right tabular-nums shrink-0 ml-2">
                {item.isEmpty ? (
                  <>
                    <p className="text-[11.5px] font-semibold text-slate-400 dark:text-slate-500">
                      0,00 kg
                    </p>
                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      {item.emptyText}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[12.5px] font-bold text-slate-900 dark:text-white">
                      {formatNumberId(item.berat, 2)} kg
                    </p>
                    <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                      {formatNumberId(item.persen, 1)}%
                    </p>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}