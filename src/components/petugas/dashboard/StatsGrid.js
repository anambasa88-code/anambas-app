"use client";

import { useState, useEffect, useRef } from "react";
import {
  Users,
  UsersRound,
  Package,
  TrendingUp,
  DollarSign,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Recycle,
  Wrench,
  FileText,
  Layers,
  ChevronRight,
  X,
} from "lucide-react";

const CATEGORY_META = {
  PLASTIK: { label: "Plastik", icon: Recycle, color: "#0ea5e9" },
  KERTAS: { label: "Kertas", icon: FileText, color: "#10b981" },
  LOGAM: { label: "Logam", icon: Wrench, color: "#475569" },
  CAMPURAN: { label: "Campuran", icon: Package, color: "#6366f1" },
  LAINNYA: { label: "Lainnya", icon: Layers, color: "#94a3b8" },
};

const formatNumberId = (value, decimals = 0) => {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value) || 0);
};

export default function StatsGrid({ data = {}, formatRupiah }) {
  const [activeModal, setActiveModal] = useState(null); // "nasabah" | "sampah" | "transaksi" | "keuangan" | null
  const modalRef = useRef(null);

  const {
    total_kg = 0,
    total_rp = 0,
    per_kategori = {},
    total_nasabah = 0,
    gender_breakdown = {},
    total_transaksi_setor = 0,
    total_transaksi_tarik = 0,
    transaksi_metode_bayar = {},
    total_penarikan_rp = 0,
    saldo_aktif = 0,
    perputaran_uang_per_metode = {},
    sampah_terkumpul = [],
  } = data;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setActiveModal(null);
    };
    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        setActiveModal(null);
      }
    };
    if (activeModal) {
      document.addEventListener("keydown", handleKeyDown);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [activeModal]);

  const totalTransaksi =
    (Number(total_transaksi_setor) || 0) + (Number(total_transaksi_tarik) || 0);

  const CARDS = [
    {
      id: "nasabah",
      title: "Total Nasabah",
      value: formatNumberId(total_nasabah, 0),
      unit: "Orang",
      subtext: `${formatNumberId(
        gender_breakdown?.LAKI_LAKI?.jumlah,
        0
      )} Laki-laki • ${formatNumberId(
        gender_breakdown?.PEREMPUAN?.jumlah,
        0
      )} Perempuan`,
      icon: Users,
      iconBg: "bg-sky-50 dark:bg-sky-950/60",
      iconColor: "text-sky-600 dark:text-sky-400",
    },
    {
      id: "sampah",
      title: "Berat Terkumpul",
      value: formatNumberId(total_kg, 2),
      unit: "Kg",
      subtext: `${formatNumberId(sampah_terkumpul.length, 0)} jenis sampah terdata`,
      icon: Package,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "transaksi",
      title: "Total Transaksi",
      value: formatNumberId(totalTransaksi, 0),
      unit: "Transaksi",
      subtext: `${formatNumberId(total_transaksi_setor, 0)} Setor • ${formatNumberId(
        total_transaksi_tarik,
        0
      )} Tarik`,
      icon: TrendingUp,
      iconBg: "bg-indigo-50 dark:bg-indigo-950/60",
      iconColor: "text-indigo-600 dark:text-indigo-400",
    },
    {
      id: "keuangan",
      title: "Perputaran Uang",
      value: formatRupiah(total_rp),
      unit: "",
      subtext: `Saldo aktif: ${formatRupiah(saldo_aktif)}`,
      icon: DollarSign,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
  ];

  const selectedCard = CARDS.find((c) => c.id === activeModal);

  const renderModalContent = () => {
    if (activeModal === "nasabah") {
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Total Nasabah Unit
            </span>
            <span className="text-[16px] font-bold text-slate-900 dark:text-white tabular-nums">
              {formatNumberId(total_nasabah, 0)} Orang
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
                  <UsersRound className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  {label}
                </span>
                <div className="text-right tabular-nums">
                  <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    {formatNumberId(gender_breakdown?.[key]?.jumlah, 0)}
                  </span>
                  <span className="text-[11px] text-slate-400 ml-1.5">
                    ({formatNumberId(gender_breakdown?.[key]?.persen, 2)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeModal === "sampah") {
      const categories = ["PLASTIK", "KERTAS", "LOGAM", "CAMPURAN", "LAINNYA"];
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/50 flex items-center justify-between">
            <span className="text-[12px] font-medium text-emerald-800 dark:text-emerald-300">
              Total Berat Terkumpul
            </span>
            <span className="text-[16px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatNumberId(total_kg, 2)} Kg
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Rincian Per Kategori
            </p>
            {categories.map((key) => {
              const meta = CATEGORY_META[key];
              const CatIcon = meta.icon;
              const berat = Number(per_kategori?.[key] || 0);
              const persen = total_kg > 0 ? (berat / total_kg) * 100 : 0;

              return (
                <div
                  key={key}
                  className="flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <span className="flex items-center gap-2 text-[13px] font-medium text-slate-700 dark:text-slate-300">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <CatIcon className="w-3.5 h-3.5 text-slate-400" />
                    {meta.label}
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

    if (activeModal === "transaksi") {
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
                  {formatNumberId(total_transaksi_setor, 0)}x
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: "#059669" }}
                  />
                  <Wallet className="w-3.5 h-3.5" /> Metode Tabung
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatNumberId(transaksi_metode_bayar?.TABUNG, 0)}x
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: "#34d399" }}
                  />
                  <DollarSign className="w-3.5 h-3.5" /> Metode Jual Langsung
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatNumberId(transaksi_metode_bayar?.JUAL_LANGSUNG, 0)}x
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
              <span className="text-[13px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                {formatNumberId(total_transaksi_tarik, 0)}x
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (activeModal === "keuangan") {
      return (
        <div className="space-y-3.5">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Breakdown Metode Bayar Setoran
            </p>
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: "#059669" }}
                  />
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" /> Tabung
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatRupiah(perputaran_uang_per_metode?.TABUNG || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: "#34d399" }}
                  />
                  <DollarSign className="w-3.5 h-3.5 text-emerald-400" /> Jual
                  Langsung
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatRupiah(perputaran_uang_per_metode?.JUAL_LANGSUNG || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 text-[13px]">
                <span className="font-semibold text-slate-800 dark:text-white">
                  Total Perputaran Uang
                </span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatRupiah(total_rp)}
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
                  {formatRupiah(perputaran_uang_per_metode?.TABUNG || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 text-[12.5px]">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <ArrowDownRight className="w-3.5 h-3.5 text-slate-500" />
                  Uang Keluar (Tarik)
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  -{formatRupiah(total_penarikan_rp)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/50 text-[13px] mt-1">
                <span className="flex items-center gap-1.5 font-semibold text-sky-900 dark:text-sky-200">
                  <Wallet className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Saldo Aktif Tersisa
                </span>
                <span className="font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatRupiah(saldo_aktif)}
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveModal(card.id)}
              className="w-full text-left p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div className="flex items-center justify-between w-full mb-3">
                <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                  {card.title}
                </span>
                <div
                  className={`w-7 h-7 rounded-lg ${card.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className={`w-3.5 h-3.5 ${card.iconColor}`} />
                </div>
              </div>

              <div className="my-0.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[22px] font-bold text-slate-900 dark:text-white tracking-tight tabular-nums leading-none">
                    {card.value}
                  </span>
                  {card.unit && (
                    <span className="text-[12px] font-medium text-slate-400">
                      {card.unit}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between w-full">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate pr-2">
                  {card.subtext}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0">
                  Detail
                  <ChevronRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Modal Detail Kartu Petugas */}
      {selectedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            ref={modalRef}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg ${selectedCard.iconBg} flex items-center justify-center`}
                >
                  <selectedCard.icon
                    className={`w-4 h-4 ${selectedCard.iconColor}`}
                  />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-slate-900 dark:text-white leading-tight">
                    Rincian {selectedCard.title}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Data operasional unit berdasarkan filter aktif
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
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