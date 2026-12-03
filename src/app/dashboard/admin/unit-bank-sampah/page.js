"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import UnitBankSampahModal from "@/components/admin/bank-sampah/UnitBankSampahModal";
import { Building2, Pencil, MapPin, Search } from "lucide-react";

export default function UnitBankSampahPage() {
  const [loading, setLoading] = useState(true);
  const [allData, setAllData] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editData, setEditData] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("bs_token");
      if (!token) {
        toast.error("Token tidak ditemukan, silakan login ulang");
        window.location.href = "/auth/login";
        return;
      }

      const res = await fetch("/api/users/admin/unit-bank-sampah", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          toast.error("Sesi berakhir, silakan login ulang");
          localStorage.clear();
          window.location.href = "/auth/login";
          return;
        }
        throw new Error("Gagal mengambil data");
      }

      const json = await res.json();
      setAllData(json.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat data unit bank sampah");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEdit = (item) => {
    setEditData(item);
    setShowModal(true);
  };

  const handleModalClose = (shouldRefresh) => {
    setShowModal(false);
    setEditData(null);
    if (shouldRefresh) fetchData();
  };

  // Filter client-side sederhana
  const filteredData = allData.filter(
    (item) =>
      item.nama_unit?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.alamat_unit?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="p-5 md:p-6 w-full">
        <div className="animate-pulse space-y-5">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-3.5 w-64 bg-slate-200/70 dark:bg-slate-800/70 rounded" />
            </div>
            <div className="h-9 w-60 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Unit Bank Sampah
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 rounded-full shadow-2xs">
              {filteredData.length} Unit
            </span>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Daftar seluruh unit pengelola bank sampah yang terdaftar dalam sistem
          </p>
        </div>

        {/* Quick Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama unit atau desa..."
            className="w-full pl-8 pr-3 py-1.5 text-[12px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
          />
        </div>
      </div>

      {/* Content */}
      {filteredData.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl py-16 px-6 text-center space-y-3 shadow-2xs">
          <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mx-auto">
            <Building2 className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
              {searchQuery ? "Unit tidak ditemukan" : "Belum ada unit bank sampah"}
            </p>
            <p className="text-[12px] text-slate-400 mt-0.5">
              {searchQuery
                ? `Tidak ada hasil yang cocok dengan "${searchQuery}"`
                : "Hubungi developer untuk setup unit baru"}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
          {/* Table header */}
          <div className="grid grid-cols-[44px_1.2fr_1.8fr_64px] gap-4 px-4 py-2.5 border-b border-slate-200/70 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/50">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              No
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Nama Unit
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Alamat Lokasi
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider text-right">
              Aksi
            </span>
          </div>

          {/* Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredData.map((item, index) => (
              <div
                key={item.id_unit}
                className="grid grid-cols-[44px_1.2fr_1.8fr_64px] gap-4 items-center px-4 py-2.5 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors group"
              >
                {/* No */}
                <span className="text-[12px] font-medium text-slate-400 tabular-nums">
                  {index + 1}
                </span>

                {/* Nama Unit */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 rounded-md flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate">
                    {item.nama_unit}
                  </span>
                </div>

                {/* Alamat */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                    {item.alamat_unit || "-"}
                  </span>
                </div>

                {/* Aksi */}
                <div className="flex justify-end">
                  <button
                    onClick={() => handleEdit(item)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 transition-colors"
                    title="Edit unit ini"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <UnitBankSampahModal
          isOpen={showModal}
          onClose={handleModalClose}
          editData={editData}
        />
      )}
    </div>
  );
}