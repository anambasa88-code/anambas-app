"use client";

import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import TambahPetugasModal from "@/components/admin/petugas/TambahPetugasModal";
import { Users, Plus, ChevronLeft, ChevronRight, Edit, KeyRound, Unlock, AlertCircle, X, Building2, } from "lucide-react";

export default function DaftarPetugasPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [units, setUnits] = useState([]);
  const [activeUnit, setActiveUnit] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editPetugas, setEditPetugas] = useState(null);

  const [confirmAction, setConfirmAction] = useState(null);
  const confirmRef = useRef(null);

  const itemsPerPage = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  const fetchUnits = async () => {
    try {
      const token = localStorage.getItem("bs_token");
      if (!token) return;
      const res = await fetch("/api/users/admin/unit-bank-sampah", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setUnits(json.data || []);
      }
    } catch (err) {
      console.error("Gagal fetch units", err);
    }
  };

  const fetchPetugas = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("bs_token");
      if (!token) {
        toast.error("Token tidak ditemukan, silakan login ulang");
        window.location.href = "/auth/login";
        return;
      }

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(activeUnit !== "all" && { unitId: activeUnit }),
      });

      const res = await fetch(`/api/users/petugas?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          toast.error("Sesi berakhir, silakan login ulang");
          localStorage.clear();
          window.location.href = "/auth/login";
          return;
        }
        throw new Error("Gagal memuat data petugas");
      }

      const json = await res.json();
      setData(json.data || []);
      setPagination(json.pagination || { total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(err.message || "Gagal memuat daftar petugas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnits();
  }, []);

  useEffect(() => {
    fetchPetugas();
  }, [activeUnit, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeUnit]);

  // Tutup modal konfirmasi kalau klik di luar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (confirmRef.current && !confirmRef.current.contains(e.target)) {
        setConfirmAction(null);
      }
    };
    if (confirmAction) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [confirmAction]);

  const openConfirm = (type, item) => {
    setConfirmAction({ type, item });
  };

  const executeAction = async () => {
    if (!confirmAction) return;
    const { type, item } = confirmAction;

    try {
      const token = localStorage.getItem("bs_token");
      let endpoint,
        bodyData = { targetUserId: item.id_user };

      if (type === "reset") {
        endpoint = "/api/auth/moderation/reset-pin";
      } else if (type === "unblock") {
        if (!item.is_blocked) return;
        endpoint = "/api/auth/moderation/unblock";
      } else {
        return;
      }

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bodyData),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Gagal melakukan aksi" }));
        throw new Error(errData.error);
      }

      toast.success(
        type === "reset"
          ? `PIN ${item.nickname} berhasil direset`
          : `${item.nickname} berhasil dibuka blokir`
      );

      fetchPetugas();
    } catch (err) {
      toast.error(err.message || "Gagal melakukan aksi");
    } finally {
      setConfirmAction(null);
    }
  };

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Daftar Petugas
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 rounded-full shadow-2xs">
              {pagination.total || data.length} Petugas
            </span>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola akun petugas operasional di setiap unit bank sampah
          </p>
        </div>

        {/* Filter & Tambah Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={activeUnit}
              onChange={(e) => setActiveUnit(e.target.value)}
              className="pl-8 pr-7 py-1.5 text-[12px] rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none shadow-2xs transition-all"
            >
              <option value="all">Semua Unit Bank Sampah</option>
              {units.map((u) => (
                <option key={u.id_unit || u.id} value={u.id_unit || u.id}>
                  {u.nama_unit}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setEditPetugas(null);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-medium rounded-lg shadow-2xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Petugas
          </button>
        </div>
      </div>

      {/* Table Content */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 space-y-3 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-lg"
            />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl py-16 px-6 text-center space-y-3 shadow-2xs">
          <div className="w-11 h-11 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mx-auto">
            <Users className="w-5 h-5 text-slate-400" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada data petugas
            </p>
            <p className="text-[12px] text-slate-400 mt-0.5">
              Belum ada petugas terdaftar pada unit yang dipilih
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/70 dark:divide-slate-800">
              <thead className="bg-slate-50/90 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-12">
                    No
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Petugas
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    NIK
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Gender
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Unit
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {data.map((petugas, index) => (
                  <tr
                    key={petugas.id_user}
                    className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap text-[12px] text-slate-400 tabular-nums">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div>
                        <p className="text-[13px] font-medium text-slate-800 dark:text-slate-100 leading-tight">
                          {petugas.nama_lengkap}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          @{petugas.nickname}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {petugas.nik || "-"}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[12px] text-slate-500 dark:text-slate-400">
                      {petugas.jenis_kelamin === "LAKI_LAKI"
                        ? "Laki-laki"
                        : "Perempuan"}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[12px] text-slate-600 dark:text-slate-300">
                      {petugas.nama_unit || "-"}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {petugas.is_blocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400 border border-red-200/60 dark:border-red-800/50">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                          Diblokir
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Aktif
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditPetugas(petugas);
                            setShowModal(true);
                          }}
                          className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-950/50 transition-colors"
                          title="Edit Petugas"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => openConfirm("reset", petugas)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-950/50 transition-colors"
                          title="Reset PIN"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>

                        {petugas.is_blocked && (
                          <button
                            onClick={() => openConfirm("unblock", petugas)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 transition-colors"
                            title="Buka Blokir"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination menyatu di footer card tabel */}
          {pagination.total > itemsPerPage && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                Halaman <span className="font-semibold text-slate-700 dark:text-slate-200">{currentPage}</span> dari{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">{pagination.totalPages}</span>
              </p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  disabled={currentPage >= pagination.totalPages}
                  className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Tambah/Edit */}
      <TambahPetugasModal
        isOpen={showModal}
        onClose={(shouldRefresh) => {
          setShowModal(false);
          setEditPetugas(null);
          if (shouldRefresh) fetchPetugas();
        }}
        editData={editPetugas}
      />

      {/* Modal Konfirmasi */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div
            ref={confirmRef}
            className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 shadow-xl"
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  confirmAction.type === "reset"
                    ? "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
                    : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                }`}
              >
                <AlertCircle className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                  {confirmAction.type === "reset"
                    ? "Reset PIN Petugas"
                    : "Buka Blokir Petugas"}
                </h3>
                <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {confirmAction.type === "reset"
                    ? `PIN ${confirmAction.item.nickname} akan dikembalikan ke default (654321).`
                    : `Akun ${confirmAction.item.nickname} akan diaktifkan kembali dan dapat login seperti biasa.`}
                </p>
              </div>

              <button
                onClick={() => setConfirmAction(null)}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-[12px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium transition-colors"
              >
                Batal
              </button>
              <button
                onClick={executeAction}
                className={`flex-1 py-2 px-3 rounded-lg text-[12px] text-white font-medium transition-colors ${
                  confirmAction.type === "reset"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                Ya, {confirmAction.type === "reset" ? "Reset PIN" : "Buka Blokir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}