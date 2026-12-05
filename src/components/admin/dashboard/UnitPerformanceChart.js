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
} from "recharts";
import { Building2, Layers, Wallet } from "lucide-react";

const CATEGORY_STACKS = [
  { key: "PLASTIK", label: "Plastik", color: "#0ea5e9" },
  { key: "KERTAS", label: "Kertas", color: "#10b981" },
  { key: "LOGAM", label: "Logam", color: "#475569" },
  { key: "CAMPURAN", label: "Campuran", color: "#6366f1" },
  { key: "LAINNYA", label: "Lainnya", color: "#94a3b8" },
];

const FINANCE_COLORS = {
  tabung: "#059669",       // Emerald 600
  jualLangsung: "#34d399", // Emerald 400
  saldoAktif: "#0284c7",   // Sky 600
};

const formatCompactRp = (val) => {
  const num = Number(val) || 0;
  if (num >= 1_000_000) return `Rp${(num / 1_000_000).toFixed(1)}jt`;
  if (num >= 1_000) return `Rp${(num / 1_000).toFixed(0)}rb`;
  return `Rp${num}`;
};

function UnitTooltip({ active, payload, metricMode, formatRupiah }) {
  if (!active || !payload || !payload.length) return null;
  const unit = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3 shadow-xl text-[12px] min-w-[215px]">
      <div className="pb-1.5 mb-2 border-b border-slate-100 dark:border-slate-800">
        <p className="font-bold text-slate-900 dark:text-white">
          {unit.fullName}
        </p>
        <p className="text-[11px] text-slate-400">
          {unit.nasabah} nasabah • {unit.totalTrx}x transaksi
        </p>
      </div>

      {metricMode === "material" ? (
        <div className="space-y-1 tabular-nums">
          {CATEGORY_STACKS.map((cat) => (
            <div key={cat.key} className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.label}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {(unit[cat.key] || 0).toFixed(1)} kg
              </span>
            </div>
          ))}
          <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between font-bold text-emerald-600 dark:text-emerald-400">
            <span>Total Berat</span>
            <span>{unit.totalKg.toFixed(1)} kg</span>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5 tabular-nums">
          <div className="flex justify-between">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: FINANCE_COLORS.tabung }}
              />
              Metode Tabung:
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {formatRupiah
                ? formatRupiah(unit.tabung)
                : formatCompactRp(unit.tabung)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: FINANCE_COLORS.jualLangsung }}
              />
              Jual Langsung:
            </span>
            <span className="font-semibold text-emerald-500 dark:text-emerald-300">
              {formatRupiah
                ? formatRupiah(unit.jualLangsung)
                : formatCompactRp(unit.jualLangsung)}
            </span>
          </div>
          <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: FINANCE_COLORS.saldoAktif }}
              />
              Saldo Aktif Unit:
            </span>
            <span className="font-bold text-sky-600 dark:text-sky-400">
              {formatRupiah
                ? formatRupiah(unit.saldoAktif)
                : formatCompactRp(unit.saldoAktif)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UnitPerformanceChart({
  per_unit = [],
  formatRupiah,
}) {
  const [metricMode, setMetricMode] = useState("material");

  const chartData = useMemo(() => {
    return [...per_unit]
      .map((u) => {
        const totalKg = Number(u.total_kg) || 0;
        const totalRp = Number(u.total_rp) || 0;
        return {
          fullName: u.nama_unit,
          shortName:
            u.nama_unit?.length > 13
              ? `${u.nama_unit.slice(0, 12)}…`
              : u.nama_unit,
          nasabah: Number(u.total_nasabah) || 0,
          totalTrx:
            (Number(u.total_transaksi_setor) || 0) +
            (Number(u.total_transaksi_tarik) || 0),
          totalKg,
          totalRp,
          PLASTIK: Number(u.per_kategori?.PLASTIK) || 0,
          KERTAS: Number(u.per_kategori?.KERTAS) || 0,
          LOGAM: Number(u.per_kategori?.LOGAM) || 0,
          CAMPURAN: Number(u.per_kategori?.CAMPURAN) || 0,
          LAINNYA: Number(u.per_kategori?.LAINNYA) || 0,
          tabung: Number(u.perputaran_uang_per_metode?.TABUNG) || 0,
          jualLangsung:
            Number(u.perputaran_uang_per_metode?.JUAL_LANGSUNG) || 0,
          saldoAktif: Number(u.saldo_aktif) || 0,
        };
      })
      .sort((a, b) =>
        metricMode === "material" ? b.totalKg - a.totalKg : b.totalRp - a.totalRp
      )
      .slice(0, 8);
  }, [per_unit, metricMode]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-[14.5px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Perbandingan Performa Unit
          </h2>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
            {metricMode === "material"
              ? "Komposisi berat sampah & spesialisasi kategori tiap unit"
              : "Perputaran dana setoran vs posisi saldo aktif unit"}
          </p>
        </div>

        {/* Toggle Metric */}
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start shrink-0">
          <button
            type="button"
            onClick={() => setMetricMode("material")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
              metricMode === "material"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-sky-500" />
            Berat Sampah
          </button>
          <button
            type="button"
            onClick={() => setMetricMode("finance")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
              metricMode === "finance"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            Keuangan
          </button>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex items-center gap-3 flex-wrap my-3 text-[11px] text-slate-600 dark:text-slate-400">
        {metricMode === "material" ? (
          CATEGORY_STACKS.map((cat) => (
            <div key={cat.key} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: cat.color }}
              />
              <span>{cat.label}</span>
            </div>
          ))
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: FINANCE_COLORS.tabung }}
              />
              <span>Metode Tabung</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: FINANCE_COLORS.jualLangsung }}
              />
              <span>Jual Langsung</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: FINANCE_COLORS.saldoAktif }}
              />
              <span>Saldo Aktif</span>
            </div>
          </>
        )}
      </div>

      {/* Vertical Bar Chart (Menjulang ke Atas) */}
      <div className="h-[275px] w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-[12px] text-slate-400">
            Belum ada data unit untuk dibandingkan
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 12, left: -10, bottom: 20 }}
              maxBarSize={32}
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
                  metricMode === "material" ? `${v}kg` : formatCompactRp(v)
                }
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                content={
                  <UnitTooltip
                    metricMode={metricMode}
                    formatRupiah={formatRupiah}
                  />
                }
              />

              {metricMode === "material" ? (
                CATEGORY_STACKS.map((cat, idx) => (
                  <Bar
                    key={cat.key}
                    dataKey={cat.key}
                    stackId="a"
                    fill={cat.color}
                    radius={
                      idx === CATEGORY_STACKS.length - 1
                        ? [5, 5, 0, 0]
                        : [0, 0, 0, 0]
                    }
                  />
                ))
              ) : (
                <>
                  <Bar
                    dataKey="tabung"
                    stackId="cash"
                    fill={FINANCE_COLORS.tabung}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="jualLangsung"
                    stackId="cash"
                    fill={FINANCE_COLORS.jualLangsung}
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    dataKey="saldoAktif"
                    fill={FINANCE_COLORS.saldoAktif}
                    radius={[5, 5, 0, 0]}
                  />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}