import { Wallet, Scale, CreditCard, ArrowDownRight } from "lucide-react";
import type { DashboardStatsGridProps } from "@/types/nasabah-dashboard";

export default function DashboardStatsGrid({
  saldoAktif = 0,
  tabungRp = 0,
  totalKg = 0,
  totalTransaksiSetor = 0,
  totalRp = 0,
  jualLangsungRp = 0,
  totalPenarikanRp = 0,
  totalTransaksiTarik = 0,
  formatRupiah,
  formatKg,
}: DashboardStatsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Saldo Aktif */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            Saldo Aktif
          </span>
          <span className="w-8 h-8 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-50/80 dark:bg-sky-950/40 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Wallet className="w-4 h-4" />
          </span>
        </div>
        <p className="mt-3 text-xl md:text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums tracking-tight">
          {formatRupiah(saldoAktif)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Akumulasi tabungan: {formatRupiah(tabungRp)}
        </p>
      </div>

      {/* Berat Terkumpul */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            Berat Terkumpul
          </span>
          <span className="w-8 h-8 rounded-lg border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Scale className="w-4 h-4" />
          </span>
        </div>
        <p className="mt-3 text-xl md:text-2xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
          {formatKg(totalKg)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Dari {totalTransaksiSetor.toLocaleString("id-ID")} kali setoran
        </p>
      </div>

      {/* Total Nilai Setoran */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            Total Nilai Setoran
          </span>
          <span className="w-8 h-8 rounded-lg border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CreditCard className="w-4 h-4" />
          </span>
        </div>
        <p className="mt-3 text-xl md:text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight">
          {formatRupiah(totalRp)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Jual langsung: {formatRupiah(jualLangsungRp)}
        </p>
      </div>

      {/* Total Penarikan */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            Total Penarikan
          </span>
          <span className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-600 dark:text-slate-400">
            <ArrowDownRight className="w-4 h-4" />
          </span>
        </div>
        <p className="mt-3 text-xl md:text-2xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
          {formatRupiah(totalPenarikanRp)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {totalTransaksiTarik.toLocaleString("id-ID")} kali penarikan dana
        </p>
      </div>
    </div>
  );
}
