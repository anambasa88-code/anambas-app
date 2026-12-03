"use client";

import {
  Building2,
  ChevronDown,
  ChevronRight,
  Trash2,
  Package,
  Waves,
  DollarSign,
  RefreshCw,
  Wallet,
  TrendingUp,
  Users,
} from "lucide-react";

const CATEGORIES = [
  { name: "PLASTIK", icon: Package },
  { name: "LOGAM", icon: Waves },
  { name: "KERTAS", icon: Trash2 },
  { name: "LAINNYA", icon: DollarSign },
  { name: "CAMPURAN", icon: RefreshCw },
];

export default function UnitTable({
  per_unit = [],
  expandedUnits = {},
  toggleUnit,
  formatRupiah,
}) {
  if (per_unit.length === 0) {
    return (
      <div className="py-12 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
        <Building2 className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
        <p className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
          Belum ada unit terdaftar
        </p>
        <p className="text-[11.5px] text-slate-400 mt-0.5">
          Data performa per unit akan tampil di sini
        </p>
      </div>
    );
  }

  return (
    <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Table Header */}
      <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_1.2fr_32px] gap-4 px-4 py-2.5 bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200/70 dark:border-slate-800 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
        <span>Unit Bank Sampah</span>
        <span className="text-right">Nasabah</span>
        <span className="text-right">Total Berat</span>
        <span className="text-right">Nilai Setoran</span>
        <span />
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {per_unit.map((unit) => {
          const isExpanded = !!expandedUnits[unit.unit_id];
          const totalTrx =
            (Number(unit.total_transaksi_setor) || 0) +
            (Number(unit.total_transaksi_tarik) || 0);

          return (
            <div key={unit.unit_id} className="bg-white dark:bg-slate-900">
              {/* Row Trigger */}
              <button
                type="button"
                onClick={() => toggleUnit(unit.unit_id)}
                className="w-full px-4 py-2.5 flex sm:grid sm:grid-cols-[2fr_1fr_1fr_1.2fr_32px] items-center justify-between gap-4 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors text-left"
              >
                {/* Nama Unit */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {unit.nama_unit}
                    </p>
                    <p className="sm:hidden text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      {unit.total_nasabah} org •{" "}
                      {(Number(unit.total_kg) || 0).toFixed(2)} kg •{" "}
                      {formatRupiah(unit.total_rp)}
                    </p>
                  </div>
                </div>

                {/* Desktop Columns */}
                <span className="hidden sm:block text-[12.5px] text-slate-600 dark:text-slate-300 text-right tabular-nums">
                  {unit.total_nasabah}{" "}
                  <span className="text-[11px] text-slate-400">org</span>
                </span>

                <span className="hidden sm:block text-[12.5px] font-medium text-slate-700 dark:text-slate-200 text-right tabular-nums">
                  {(Number(unit.total_kg) || 0).toFixed(2)}{" "}
                  <span className="text-[11px] font-normal text-slate-400">
                    kg
                  </span>
                </span>

                <span className="hidden sm:block text-[12.5px] font-semibold text-emerald-600 dark:text-emerald-400 text-right tabular-nums">
                  {formatRupiah(unit.total_rp)}
                </span>

                {/* Expand Icon */}
                <div className="flex justify-end text-slate-400">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </div>
              </button>

              {/* Expandable Sub-Panel */}
              {isExpanded && (
                <div className="px-4 py-3.5 bg-slate-50/70 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* 1. Kategori Sampah */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-emerald-500" />
                        Kategori Sampah
                      </p>
                      <div className="space-y-1.5">
                        {CATEGORIES.map(({ name, icon: Icon }) => {
                          const berat = Number(unit.per_kategori?.[name] || 0);
                          return (
                            <div
                              key={name}
                              className="flex justify-between items-center text-[12px]"
                            >
                              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                <Icon className="w-3 h-3 text-slate-400" />
                                {name.charAt(0) + name.slice(1).toLowerCase()}
                              </span>
                              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {berat.toFixed(1)} kg
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Aktivitas Transaksi */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
                        Aktivitas Transaksi
                      </p>
                      <div className="space-y-1.5 text-[12px]">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 dark:text-slate-400">
                            Total Transaksi
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {totalTrx.toLocaleString("id-ID")}x
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 dark:text-slate-400">
                            Setoran
                          </span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {(
                              Number(unit.total_transaksi_setor) || 0
                            ).toLocaleString("id-ID")}
                            x
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 dark:text-slate-400">
                            Penarikan
                          </span>
                          <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                            {(
                              Number(unit.total_transaksi_tarik) || 0
                            ).toLocaleString("id-ID")}
                            x
                          </span>
                        </div>
                        <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="flex items-center gap-1 text-slate-500">
                            <Users className="w-3 h-3" /> Nasabah Aktif
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            {unit.total_nasabah} Org
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 3. Perputaran Uang */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-violet-500" />
                        Perputaran Uang
                      </p>
                      <div className="space-y-1.5 text-[12px]">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 dark:text-slate-400">
                            Metode Tabung
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                            {formatRupiah(
                              unit.perputaran_uang_per_metode?.TABUNG || 0
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 dark:text-slate-400">
                            Jual Langsung
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                            {formatRupiah(
                              unit.perputaran_uang_per_metode?.JUAL_LANGSUNG ||
                                0
                            )}
                          </span>
                        </div>
                        <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            Total Nilai
                          </span>
                          <span className="font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                            {formatRupiah(unit.total_rp)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 4. Saldo Unit */}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between space-y-2">
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <Wallet className="w-3.5 h-3.5 text-emerald-500" />
                          Posisi Saldo Unit
                        </p>
                        <div className="space-y-1.5 text-[12px]">
                          <div className="flex justify-between items-center">
                            <span className="text-slate-500 dark:text-slate-400">
                              Masuk (Tabung)
                            </span>
                            <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                              {formatRupiah(
                                unit.perputaran_uang_per_metode?.TABUNG || 0
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-500 dark:text-slate-400">
                              Jual Langsung
                            </span>
                            <span className="font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                              {formatRupiah(
                                unit.perputaran_uang_per_metode
                                  ?.JUAL_LANGSUNG || 0
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-2.5 py-1.5 rounded-md bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/50 flex justify-between items-center text-[12px]">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          Saldo Aktif
                        </span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatRupiah(unit.saldo_aktif || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}