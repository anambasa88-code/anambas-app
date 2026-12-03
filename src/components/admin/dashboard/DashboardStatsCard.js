"use client";

import { useState, useEffect, useRef } from "react";
import { Users, UsersRound, Package, TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownRight, Recycle, Wrench, FileText, Layers, ChevronRight, X, } from "lucide-react";

const CATEGORY_ICONS = {
  PLASTIK: Recycle,
  LOGAM: Wrench,
  KERTAS: FileText,
  LAINNYA: Layers,
  CAMPURAN: Package,
};

const formatNumberId = (value, decimals = 0) => {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value) || 0);
};

export default function DashboardStatsCard({
  type,
  global = {},
  formatRupiah,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const modalRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const globalSampah = global.sampah_terkumpul || [];
  const totalBerat = globalSampah.reduce(
    (sum, item) => sum + (Number(item.total_berat) || 0),
    0
  );
  const totalTransaksi =
    (Number(global.total_transaksi_setor) || 0) +
    (Number(global.total_transaksi_tarik) || 0);

  const CONFIG = {
    nasabah: {
      title: "Total Nasabah",
      value: formatNumberId(global.total_nasabah, 0),
      unit: "Orang",
      subtext: `${formatNumberId(
        global.gender_breakdown?.LAKI_LAKI?.jumlah,
        0
      )} Laki-laki • ${formatNumberId(
        global.gender_breakdown?.PEREMPUAN?.jumlah,
        0
      )} Perempuan`,
      icon: Users,
      iconBg: "bg-blue-50 dark:bg-blue-950/60",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    sampah: {
      title: "Total Sampah Terkumpul",
      value: formatNumberId(totalBerat, 2),
      unit: "Kg",
      subtext: `${formatNumberId(globalSampah.length, 0)} jenis sampah terdata`,
      icon: Package,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    transaksi: {
      title: "Total Transaksi",
      value: formatNumberId(totalTransaksi, 0),
      unit: "Transaksi",
      subtext: `${formatNumberId(
        global.total_transaksi_setor,
        0
      )} Setor • ${formatNumberId(global.total_transaksi_tarik, 0)} Tarik`,
      icon: TrendingUp,
      iconBg: "bg-amber-50 dark:bg-amber-950/60",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
    keuangan: {
      title: "Perputaran Uang",
      value: formatRupiah(global.total_rp),
      unit: "",
      subtext: `Saldo aktif: ${formatRupiah(global.saldo_aktif || 0)}`,
      icon: DollarSign,
      iconBg: "bg-violet-50 dark:bg-violet-950/60",
      iconColor: "text-violet-600 dark:text-violet-400",
    },
  };

  const current = CONFIG[type];
  if (!current) return null;

  const Icon = current.icon;

  const renderModalContent = () => {
    if (type === "nasabah") {
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Total Nasabah Terdaftar
            </span>
            <span className="text-[16px] font-bold text-slate-900 dark:text-white tabular-nums">
              {formatNumberId(global.total_nasabah, 0)} Orang
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Komposisi Gender
            </p>
            {[
              { key: "LAKI_LAKI", label: "Laki-laki" },
              { key: "PEREMPUAN", label: "Perempuan" },
            ].map(({ key, label }) => (
              <div
                key={key}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <span className="flex items-center gap-2 text-[13px] text-slate-700 dark:text-slate-300">
                  <UsersRound className="w-4 h-4 text-blue-500" />
                  {label}
                </span>
                <div className="text-right tabular-nums">
                  <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    {formatNumberId(global.gender_breakdown?.[key]?.jumlah, 0)}
                  </span>
                  <span className="text-[11px] text-slate-400 ml-1.5">
                    ({formatNumberId(global.gender_breakdown?.[key]?.persen, 2)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (type === "sampah") {
      const allCategories = [
        "PLASTIK",
        "LOGAM",
        "KERTAS",
        "LAINNYA",
        "CAMPURAN",
      ];
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/50 flex items-center justify-between">
            <span className="text-[12px] font-medium text-emerald-800 dark:text-emerald-300">
              Akumulasi Berat Global
            </span>
            <span className="text-[16px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatNumberId(totalBerat, 2)} Kg
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Rincian Per Kategori
            </p>
            {allCategories.map((name) => {
              const CatIcon = CATEGORY_ICONS[name] || Package;
              const berat = Number(global.per_kategori?.[name] || 0);
              const persen = totalBerat > 0 ? (berat / totalBerat) * 100 : 0;
              return (
                <div
                  key={name}
                  className="flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <span className="flex items-center gap-2 text-[13px] font-medium text-slate-700 dark:text-slate-300">
                    <CatIcon className="w-3.5 h-3.5 text-slate-400" />
                    {name.charAt(0) + name.slice(1).toLowerCase()}
                  </span>
                  <div className="text-right tabular-nums">
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                      {formatNumberId(berat, 2)} kg
                    </span>
                    <span className="text-[11px] text-slate-400 ml-1.5">
                      ({formatNumberId(persen, 1)}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (type === "transaksi") {
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Total Aktivitas Transaksi
            </span>
            <span className="text-[16px] font-bold text-slate-900 dark:text-white tabular-nums">
              {formatNumberId(totalTransaksi, 0)} Transaksi
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Transaksi Setoran
            </p>
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/50 dark:bg-slate-800/30">
                <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                  Total Setoran
                </span>
                <span className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatNumberId(global.total_transaksi_setor, 0)}x
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-500">
                  <Wallet className="w-3.5 h-3.5" /> Metode Tabung
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatNumberId(global.transaksi_metode_bayar?.TABUNG, 0)}x
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-500">
                  <DollarSign className="w-3.5 h-3.5" /> Metode Jual Langsung
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatNumberId(
                    global.transaksi_metode_bayar?.JUAL_LANGSUNG,
                    0
                  )}
                  x
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Transaksi Penarikan
            </p>
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
              <span className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
                Total Penarikan Saldo
              </span>
              <span className="text-[13px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatNumberId(global.total_transaksi_tarik, 0)}x
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (type === "keuangan") {
      return (
        <div className="space-y-3.5">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Breakdown Metode Bayar Setoran
            </p>
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Wallet className="w-3.5 h-3.5 text-slate-400" /> Tabung
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatRupiah(global.perputaran_uang_per_metode?.TABUNG || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Jual
                  Langsung
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatRupiah(
                    global.perputaran_uang_per_metode?.JUAL_LANGSUNG || 0
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 text-[13px]">
                <span className="font-semibold text-slate-800 dark:text-white">
                  Total Perputaran Uang
                </span>
                <span className="font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                  {formatRupiah(global.total_rp || 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Arus Saldo Tabungan Nasabah
            </p>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/40 text-[12.5px]">
                <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Uang Masuk (Tabung)
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatRupiah(global.perputaran_uang_per_metode?.TABUNG || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-800/40 text-[12.5px]">
                <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  Uang Keluar (Tarik)
                </span>
                <span className="font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                  -{formatRupiah(global.total_penarikan_rp || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[13px] mt-1">
                <span className="flex items-center gap-1.5 font-medium">
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  Saldo Aktif Tersisa
                </span>
                <span className="font-bold text-emerald-400 tabular-nums">
                  {formatRupiah(global.saldo_aktif || 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm transition-all flex flex-col justify-between group cursor-pointer"
      >
        <div className="flex items-center justify-between w-full mb-3">
          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            {current.title}
          </span>
          <div
            className={`w-7 h-7 rounded-lg ${current.iconBg} flex items-center justify-center shrink-0`}
          >
            <Icon className={`w-3.5 h-3.5 ${current.iconColor}`} />
          </div>
        </div>

        <div className="my-0.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[22px] font-bold text-slate-900 dark:text-white tracking-tight tabular-nums leading-none">
              {current.value}
            </span>
            {current.unit && (
              <span className="text-[12px] font-medium text-slate-400">
                {current.unit}
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between w-full">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate pr-2">
            {current.subtext}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0">
            Detail
            <ChevronRight className="w-3 h-3" />
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            ref={modalRef}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg ${current.iconBg} flex items-center justify-center`}
                >
                  <Icon className={`w-4 h-4 ${current.iconColor}`} />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-slate-900 dark:text-white leading-tight">
                    Rincian {current.title}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Data agregat berdasarkan filter aktif
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">{renderModalContent()}</div>
          </div>
        </div>
      )}
    </>
  );
}