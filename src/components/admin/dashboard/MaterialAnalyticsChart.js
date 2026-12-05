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
import { Scale, Repeat, Filter, TrendingUp } from "lucide-react";

const formatNumberId = (value, decimals = 1) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value) || 0);

const CATEGORY_CONFIG = {
  PLASTIK: { label: "Plastik", color: "#0ea5e9" },
  KERTAS: { label: "Kertas", color: "#10b981" },
  LOGAM: { label: "Logam", color: "#475569" },
  CAMPURAN: { label: "Campuran", color: "#6366f1" },
  LAINNYA: { label: "Lainnya", color: "#94a3b8" },
};

/* Tooltip Detail Item */
function MaterialTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const meta = CATEGORY_CONFIG[item.kategori] || CATEGORY_CONFIG.LAINNYA;

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3 shadow-xl text-[12px] max-w-[270px]">
      <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
        <span className="font-bold text-slate-900 dark:text-white leading-snug">
          {item.name}
        </span>
        <span
          className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-white shrink-0"
          style={{ backgroundColor: meta.color }}
        >
          {meta.label}
        </span>
      </div>
      <div className="space-y-1 mt-2 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Total Berat:</span>
          <span className="font-bold text-slate-900 dark:text-white">
            {formatNumberId(item.berat, 2)} kg ({item.share}%)
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Frekuensi Setor:</span>
          <span className="font-semibold text-sky-600 dark:text-sky-400">
            {item.transaksi.toLocaleString("id-ID")}x transaksi
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Rata-rata / Setor:</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {formatNumberId(item.avgKg, 2)} kg
          </span>
        </div>
      </div>
    </div>
  );
}

export default function MaterialAnalyticsChart({
  filteredGlobalSampah = [],
  perKategori = {},
}) {
  const [sortBy, setSortBy] = useState("berat"); // 'berat' | 'transaksi'
  const [selectedCat, setSelectedCat] = useState("SEMUA");

  const { chartData, categorySummary, totalBeratAll } = useMemo(() => {
    const rawItems = Array.isArray(filteredGlobalSampah)
      ? filteredGlobalSampah
      : [];

    // 1. Ringkasan per Kategori Utama
    const catTotals = {};
    Object.keys(CATEGORY_CONFIG).forEach((k) => {
      catTotals[k] = Number(perKategori?.[k]) || 0;
    });

    if (rawItems.length > 0) {
      Object.keys(catTotals).forEach((k) => (catTotals[k] = 0));
      rawItems.forEach((item) => {
        const cat = item.kategori_utama || "LAINNYA";
        catTotals[cat] = (catTotals[cat] || 0) + (Number(item.total_berat) || 0);
      });
    }

    const totalAll = Object.values(catTotals).reduce((a, b) => a + b, 0);

    const catSummary = Object.entries(CATEGORY_CONFIG)
      .map(([key, meta]) => {
        const val = catTotals[key] || 0;
        return {
          key,
          ...meta,
          value: val,
          percent: totalAll > 0 ? ((val / totalAll) * 100).toFixed(1) : "0.0",
        };
      })
      .sort((a, b) => b.value - a.value);

    // 2. Filter & Urutkan Item
    const filteredItems = rawItems
      .filter(
        (item) =>
          selectedCat === "SEMUA" ||
          (item.kategori_utama || "LAINNYA") === selectedCat
      )
      .map((item) => {
        const berat = Number(item.total_berat) || 0;
        const transaksi = Number(item.total_transaksi) || 0;
        const meta =
          CATEGORY_CONFIG[item.kategori_utama || "LAINNYA"] ||
          CATEGORY_CONFIG.LAINNYA;

        return {
          name: item.nama_sampah || "Tidak Diketahui",
          shortName:
            (item.nama_sampah || "").length > 13
              ? `${item.nama_sampah.slice(0, 12)}…`
              : item.nama_sampah || "Tidak Diketahui",
          kategori: item.kategori_utama || "LAINNYA",
          color: meta.color,
          berat,
          transaksi,
          avgKg: transaksi > 0 ? berat / transaksi : 0,
        };
      })
      .filter((i) => i.berat > 0)
      .sort((a, b) =>
        sortBy === "berat" ? b.berat - a.berat : b.transaksi - a.transaksi
      );

    const scopeTotalBerat = filteredItems.reduce((sum, i) => sum + i.berat, 0);

    // 3. Top 8 Vertical Bar + Label Angka di Puncak Batang
    const topItems = filteredItems.slice(0, 8).map((item) => ({
      ...item,
      share:
        scopeTotalBerat > 0
          ? ((item.berat / scopeTotalBerat) * 100).toFixed(1)
          : "0.0",
      displayLabel:
        sortBy === "berat"
          ? `${formatNumberId(item.berat, 0)}kg`
          : `${item.transaksi.toLocaleString("id-ID")}x`,
    }));

    return {
      chartData: topItems,
      categorySummary: catSummary,
      totalBeratAll: totalAll,
    };
  }, [filteredGlobalSampah, perKategori, selectedCat, sortBy]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs flex flex-col justify-between h-full">
      {/* Header & Metric Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-[14.5px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Peringkat & Komposisi Sampah
          </h2>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
            {sortBy === "berat"
              ? "8 jenis sampah dengan akumulasi berat terbesar"
              : "8 jenis sampah paling sering disetor oleh nasabah"}
            {" • "}Total:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              {formatNumberId(totalBeratAll, 1)} kg
            </span>
          </p>
        </div>

        {/* Toggle Urutkan Berdasarkan */}
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start shrink-0">
          <button
            type="button"
            onClick={() => setSortBy("berat")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
              sortBy === "berat"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-emerald-600" />
            Berat (kg)
          </button>
          <button
            type="button"
            onClick={() => setSortBy("transaksi")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
              sortBy === "transaksi"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Repeat className="w-3.5 h-3.5 text-sky-500" />
            Frekuensi Setor
          </button>
        </div>
      </div>

      {/* Category Distribution Bar + Filter Pills */}
      <div className="my-3.5 space-y-2.5">
        <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-0.5">
          {categorySummary.map((cat) =>
            Number(cat.percent) > 0 ? (
              <button
                key={cat.key}
                type="button"
                title={`${cat.label}: ${formatNumberId(cat.value, 1)} kg (${cat.percent}%)`}
                onClick={() =>
                  setSelectedCat(selectedCat === cat.key ? "SEMUA" : cat.key)
                }
                style={{
                  width: `${cat.percent}%`,
                  backgroundColor: cat.color,
                }}
                className={`h-full transition-all duration-300 hover:opacity-85 ${
                  selectedCat !== "SEMUA" && selectedCat !== cat.key
                    ? "opacity-30"
                    : "opacity-100"
                }`}
              />
            ) : null
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCat("SEMUA")}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-all ${
              selectedCat === "SEMUA"
                ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white"
                : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-slate-200/70 dark:border-slate-700"
            }`}
          >
            <Filter className="w-2.5 h-2.5" />
            Semua (100%)
          </button>

          {categorySummary.map((cat) => {
            const isSelected = selectedCat === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCat(isSelected ? "SEMUA" : cat.key)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium border transition-all tabular-nums ${
                  isSelected
                    ? "bg-slate-100 dark:bg-slate-800 border-slate-400 dark:border-slate-500 text-slate-900 dark:text-white font-semibold"
                    : "bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.label}</span>
                <span className="text-slate-400">{cat.percent}%</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Vertical Bar Chart (Menjulang ke Atas) */}
      <div className="h-[275px] w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-[12px] text-slate-400">
            Belum ada rincian jenis sampah pada filter ini
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 20, right: 12, left: -12, bottom: 20 }}
              maxBarSize={36}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.18)"
              />
              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 10.5, fill: "#64748b", fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={50}
              />
              <YAxis
                tick={{ fontSize: 10.5, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  sortBy === "berat" ? `${v}kg` : `${v}x`
                }
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                content={<MaterialTooltip />}
              />
              <Bar dataKey={sortBy} radius={[6, 6, 0, 0]}>
                {chartData.map((entry, idx) => (
                  <Cell key={`bar-${idx}`} fill={entry.color} />
                ))}
                <LabelList
                  dataKey="displayLabel"
                  position="top"
                  offset={6}
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    fill: "#64748b",
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}