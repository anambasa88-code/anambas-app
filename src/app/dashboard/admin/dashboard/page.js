"use client";

import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import ExportDashboardAdmin from "@/components/admin/dashboard/ExportDashboardAdmin";
import DashboardStatsCard from "@/components/admin/dashboard/DashboardStatsCard";
import UnitTable from "@/components/admin/dashboard/UnitTable";
import FilterControls from "@/components/admin/dashboard/FilterControls";
import ExportButtons from "@/components/admin/dashboard/ExportButtons";
import GlobalSampahTable from "@/components/admin/dashboard/GlobalSampahTable";
import TrendChart from "@/components/admin/dashboard/TrendChart";
import { RefreshCw, FileSpreadsheet, Building2 } from "lucide-react";
import CategoryBreakdownChart from "@/components/admin/dashboard/CategoryBreakdownChart";


export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [expandedUnits, setExpandedUnits] = useState({});
  const [activeTab, setActiveTab] = useState("SEMUA");
  const [granularity, setGranularity] = useState("day"); // "day" | "week" | "month"
  const [filters, setFilters] = useState({
    mode: "DATE",
    startDate: "",
    endDate: "",
    startMonth: "",
    endMonth: "",
  });
  const exportRef = useRef();

  const [data, setData] = useState({
    global: {
      total_kg: 0,
      total_rp: 0,
      per_tipe: {},
      per_kategori: {},
      total_nasabah: 0,
      gender_breakdown: {},
      total_transaksi_setor: 0,
      total_transaksi_tarik: 0,
      transaksi_metode_bayar: {},
      perputaran_uang_per_metode: {},
      total_penarikan_rp: 0,
      saldo_aktif: 0,
    },
    per_unit: [],
    trend: [],
  });

  const filteredGlobalSampah =
    data.global?.sampah_terkumpul?.filter((item) => {
      return activeTab === "SEMUA" || item.kategori_utama === activeTab;
    }) || [];

  const fetchData = async (overrideGranularity = granularity) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("bs_token");
      if (!token) {
        toast.error("Token tidak ditemukan");
        return;
      }

      const params = new URLSearchParams();
      params.append("granularity", overrideGranularity);

      if (filters.mode === "DATE") {
        if (filters.startDate) params.append("startDate", filters.startDate);
        if (filters.endDate) params.append("endDate", filters.endDate);
      } else {
        if (filters.startMonth) {
          params.append("startDate", `${filters.startMonth}-01`);
        }
        if (filters.endMonth) {
          const [y, m] = filters.endMonth.split("-").map(Number);
          const lastDay = new Date(y, m, 0).getDate();
          params.append(
            "endDate",
            `${filters.endMonth}-${String(lastDay).padStart(2, "0")}`
          );
        }
      }

      const res = await fetch(
        `/api/users/admin/dashboard?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) throw new Error("Gagal mengambil data");
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleGranularityChange = (newGranularity) => {
    setGranularity(newGranularity);
    fetchData(newGranularity);
  };

  const handleFilter = () => {
    fetchData();
  };

  const toggleUnit = (unitId) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitId]: !prev[unitId],
    }));
  };

  const formatRupiah = (num) => {
    const value = Number(num) || 0;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const { global, per_unit, trend = [] } = data;

  if (loading && !data.global.total_nasabah && trend.length === 0) {
    return (
      <div className="p-5 md:p-6 w-full">
        <div className="animate-pulse space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-6 w-48 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-64 rounded bg-slate-200/70 dark:bg-slate-800/70" />
            </div>
            <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-14 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
              />
            ))}
          </div>
          <div className="h-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Ringkasan Eksekutif
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 rounded-full">
              {per_unit?.length || 0} Unit Aktif
            </span>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Monitoring performa operasional, tren pertumbuhan, dan perputaran saldo seluruh unit
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButtons exportRef={exportRef} />
          <button
            onClick={() => fetchData()}
            disabled={loading}
            title="Muat ulang data"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 shadow-2xs">
        <FilterControls
          filters={filters}
          setFilters={setFilters}
          handleFilter={handleFilter}
        />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStatsCard
          type="nasabah"
          global={global}
          formatRupiah={formatRupiah}
        />
        <DashboardStatsCard
          type="sampah"
          global={global}
          formatRupiah={formatRupiah}
        />
        <DashboardStatsCard
          type="transaksi"
          global={global}
          formatRupiah={formatRupiah}
        />
        <DashboardStatsCard
          type="keuangan"
          global={global}
          formatRupiah={formatRupiah}
        />
      </div>

     {/* Trend Chart SaaS (Per Hari / Per Pekan / Per Bulan) */}
      <TrendChart
        trendData={trend}
        granularity={granularity}
        onGranularityChange={handleGranularityChange}
        loading={loading}
      />

      {/* Analytics Grid: Peta Sebaran Anambas + Komposisi Kategori */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7">
         
        </div>
        <div className="xl:col-span-5">
          <CategoryBreakdownChart perKategori={global.per_kategori} />
        </div>
      </div>

      

      {/* Global Sampah Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Rekapitulasi Sampah Global
              <span className="text-[11px] font-medium text-slate-400">
                ({filteredGlobalSampah.length} Jenis)
              </span>
            </h2>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Akumulasi berat dan frekuensi transaksi berdasarkan kategori sampah
            </p>
          </div>
        </div>

        <GlobalSampahTable
          filteredGlobalSampah={filteredGlobalSampah}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      </div>

      {/* Per Unit Breakdown Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 md:p-5 shadow-2xs space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <h2 className="text-[14px] font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Performa Per Unit Bank Sampah
          </h2>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
            Klik baris unit untuk melihat rincian performa masing-masing lokasi
          </p>
        </div>

        <UnitTable
          per_unit={per_unit}
          expandedUnits={expandedUnits}
          toggleUnit={toggleUnit}
          formatRupiah={formatRupiah}
        />
      </div>

      {/* Export Component (Hidden) */}
      <ExportDashboardAdmin
        ref={exportRef}
        data={data}
        filters={filters}
        activeTab={activeTab}
      />
    </div>
  );
}