"use client";

import { useState, useEffect, useRef } from "react";
import { Wallet, Package, TrendingUp, TrendingDown, Recycle, FileText, Wrench, Layers, ChevronRight, ArrowUpRight, ArrowDownRight, X, } from "lucide-react";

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

export default function NasabahStatsGrid({
  nasabah,
  summary = {},
  formatRupiah,
  isLoading,
}) {
  const [activeModal, setActiveModal] = useState(null); // "saldo" | "sampah" | "setor" | "tarik" | null
  const modalRef = useRef(null);

  const {
    totalSetorCount = 0,
    totalTarikCount = 0,
    totalNilaiSetor = 0,
    totalNilaiTarik = 0,
    totalBeratSampah = 0,
    beratPerKategori = {},
  } = summary || {};

  const saldoAktif = Number(nasabah?.total_saldo || 0);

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

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[116px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 animate-pulse flex flex-col justify-between"
          >
            <div className="flex justify-between items-center">
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="h-6 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-36 bg-slate-100 dark:bg-slate-800/70 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const CARDS = [
    {
      id: "saldo",
      title: "Saldo Aktif",
      value: formatRupiah(saldoAktif),
      unit: "",
      subtext: "Saldo tersedia untuk ditarik",
      icon: Wallet,
      iconBg: "bg-sky-50 dark:bg-sky-950/60",
      iconColor: "text-[#0284c7] dark:text-sky-400",
    },
    {
      id: "sampah",
      title: "Berat Terkumpul",
      value: formatNumberId(totalBeratSampah, 2),
      unit: "Kg",
      subtext: "Klik untuk rincian kategori sampah",
      icon: Package,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "setor",
      title: "Total Setor",
      value: formatNumberId(totalSetorCount, 0),
      unit: "Transaksi",
      subtext: `Nilai: ${formatRupiah(totalNilaiSetor)}`,
      icon: TrendingUp,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
      iconColor: "text-[#059669] dark:text-emerald-400",
    },
    {
      id: "tarik",
      title: "Total Tarik",
      value: formatNumberId(totalTarikCount, 0),
      unit: "Transaksi",
      subtext: `Nilai: ${formatRupiah(totalNilaiTarik)}`,
      icon: TrendingDown,
      iconBg: "bg-amber-50 dark:bg-amber-950/60",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
  ];

  const selectedCard = CARDS.find((c) => c.id === activeModal);

  const renderModalContent = () => {
    if (activeModal === "sampah") {
      const categories = ["PLASTIK", "KERTAS", "LOGAM", "CAMPURAN", "LAINNYA"];
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/50 flex items-center justify-between">
            <span className="text-[12px] font-medium text-emerald-800 dark:text-emerald-300">
              Total Berat Terkumpul
            </span>
            <span className="text-[16px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatNumberId(totalBeratSampah, 2)} Kg
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Rincian Per Kategori
            </p>
            {categories.map((key) => {
              const meta = CATEGORY_META[key];
              const CatIcon = meta.icon;
              const berat = Number(beratPerKategori?.[key] || 0);
              const persen =
                totalBeratSampah > 0 ? (berat / totalBeratSampah) * 100 : 0;

              return (
                <div
                  key={key}
                  className="flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <span className="flex items-center gap-2 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <CatIcon className="w-3.5 h-3.5 text-slate-400" />
                    {meta.label}
                  </span>
                  <div className="text-right tabular-nums">
                    <span className="text-[12.5px] font-semibold text-slate-900 dark:text-white">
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

    if (activeModal === "saldo") {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/40 text-[12.5px]">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <ArrowUpRight className="w-3.5 h-3.5" />
              Total Nilai Setoran
            </span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatRupiah(totalNilaiSetor)}
            </span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 text-[12.5px]">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <ArrowDownRight className="w-3.5 h-3.5 text-slate-500" />
              Total Penarikan Tunai
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              -{formatRupiah(totalNilaiTarik)}
            </span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-3 rounded-lg bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/50 text-[13px]">
            <span className="flex items-center gap-1.5 font-semibold text-sky-900 dark:text-sky-200">
              <Wallet className="w-3.5 h-3.5 text-[#0284c7] dark:text-sky-400" />
              Saldo Aktif Tersisa
            </span>
            <span className="font-bold text-[#0284c7] dark:text-sky-400 tabular-nums">
              {formatRupiah(saldoAktif)}
            </span>
          </div>
        </div>
      );
    }

    if (activeModal === "setor" || activeModal === "tarik") {
      const isSetor = activeModal === "setor";
      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Frekuensi {isSetor ? "Setoran" : "Penarikan"}
            </span>
            <span className="text-[15px] font-bold text-slate-900 dark:text-white tabular-nums">
              {formatNumberId(isSetor ? totalSetorCount : totalTarikCount, 0)}x
              transaksi
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Akumulasi Nilai {isSetor ? "Setoran" : "Penarikan"}
            </span>
            <span
              className={`text-[15px] font-bold tabular-nums ${
                isSetor
                  ? "text-[#059669] dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {formatRupiah(isSetor ? totalNilaiSetor : totalNilaiTarik)}
            </span>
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
              className="w-full text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div className="flex items-center justify-between w-full mb-2.5">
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
                  <span className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight tabular-nums leading-none">
                    {card.value}
                  </span>
                  {card.unit && (
                    <span className="text-[11.5px] font-medium text-slate-400">
                      {card.unit}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between w-full">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate pr-2 tabular-nums">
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

      {/* Modal Detail Kartu */}
      {selectedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            ref={modalRef}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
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
                    Ringkasan aktivitas nasabah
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