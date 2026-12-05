"use client";

import { useEffect, useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData, } from "@tanstack/react-query";
import { toast } from "sonner";
import TambahPetugasModal from "@/components/admin/petugas/TambahPetugasModal";
import { Users, Plus, ChevronLeft, ChevronRight, Edit, KeyRound, Unlock, AlertCircle, X, Building2, } from "lucide-react";

const ITEMS_PER_PAGE = 20;

const handleAuthRedirect = () => {
  localStorage.clear();
  window.location.href = "/auth/login";
};

async function fetchUnits({ signal }) {
  const token = localStorage.getItem("bs_token");
  if (!token) {
    handleAuthRedirect();
    throw new Error("Token tidak ditemukan, silakan login ulang");
  }

  const res = await fetch("/api/users/admin/unit-bank-sampah", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      handleAuthRedirect();
      throw new Error("Sesi berakhir, silakan login ulang");
    }
    throw new Error("Gagal memuat daftar unit bank sampah");
  }

  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : [];
}

async function fetchPetugas({ queryKey, signal }) {
  const [, { activeUnit, currentPage }] = queryKey;

  const token = localStorage.getItem("bs_token");
  if (!token) {
    handleAuthRedirect();
    throw new Error("Token tidak ditemukan, silakan login ulang");
  }

  const params = new URLSearchParams({
    page: String(currentPage),
    limit: String(ITEMS_PER_PAGE),
    ...(activeUnit !== "all" && { unitId: activeUnit }),
  });

  const res = await fetch(`/api/users/petugas?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      handleAuthRedirect();
      throw new Error("Sesi berakhir, silakan login ulang");
    }
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.message || "Gagal memuat data petugas");
  }

  const json = await res.json();
  return {
    data: Array.isArray(json?.data) ? json.data : [],
    pagination: json?.pagination || { total: 0, totalPages: 1 },
  };
}

export default function DaftarPetugasPage() {
  const queryClient = useQueryClient();

  const [activeUnit, setActiveUnit] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editPetugas, setEditPetugas] = useState(null);

  const [confirmAction, setConfirmAction] = useState(null);
  const confirmRef = useRef(null);

  // Query daftar unit bank sampah (cache lebih lama karena jarang berubah)
  const { data: units = [] } = useQuery({
    queryKey: ["admin-units"],
    queryFn: fetchUnits,
    staleTime: 5 * 60 * 1000,
  });

  // Query daftar petugas dengan pagination & filter unit
  const {
    data: petugasResponse = { data: [], pagination: { total: 0, totalPages: 1 } },
    isLoading,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ["admin-petugas", { activeUnit, currentPage }],
    queryFn: fetchPetugas,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (isError && error) {
      toast.error(error.message || "Gagal memuat daftar petugas");
    }
  }, [isError, error]);

  // Mutasi Reset PIN & Buka Blokir (Anti Double-Submit & Auto Cache Invalidation)
  const moderationMutation = useMutation({
    mutationFn: async ({ type, item }) => {
      const token = localStorage.getItem("bs_token");
      if (!token) {
        handleAuthRedirect();
        throw new Error("Token tidak ditemukan, silakan login ulang");
      }

      let endpoint = "";
      if (type === "reset") {
        endpoint = "/api/auth/moderation/reset-pin";
      } else if (type === "unblock") {
        if (!item.is_blocked) {
          throw new Error("Akun petugas tidak dalam status terblokir");
        }
        endpoint = "/api/auth/moderation/unblock";
      } else {
        throw new Error("Aksi moderasi tidak valid");
      }

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUserId: item.id_user }),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Gagal melakukan aksi" }));
        throw new Error(errData?.error || errData?.message || "Gagal melakukan aksi");
      }

      return { type, item };
    },
    onSuccess: ({ type, item }) => {
      toast.success(
        type === "reset"
          ? `PIN ${item.nickname} berhasil direset`
          : `${item.nickname} berhasil dibuka blokir`
      );
      setConfirmAction(null);
      queryClient.invalidateQueries({ queryKey: ["admin-petugas"] });
    },
    onError: (err) => {
      toast.error(err.message || "Gagal melakukan aksi");
    },
  });

  // Tutup modal konfirmasi kalau klik di luar (kecuali saat sedang memproses)
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moderationMutation.isPending) return;
      if (confirmRef.current && !confirmRef.current.contains(e.target)) {
        setConfirmAction(null);
      }
    };
    if (confirmAction) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [confirmAction, moderationMutation.isPending]);

  const handleUnitChange = (e) => {
    setActiveUnit(e.target.value);
    setCurrentPage(1);
  };

  const openConfirm = (type, item) => {
    setConfirmAction({ type, item });
  };

  const executeAction = () => {
    if (!confirmAction || moderationMutation.isPending) return;
    moderationMutation.mutate(confirmAction);
  };

  const petugasList = Array.isArray(petugasResponse.data)
    ? petugasResponse.data
    : [];
  const pagination = petugasResponse.pagination || { total: 0, totalPages: 1 };
  const safeUnits = Array.isArray(units) ? units : [];

  return (
    <div className="p-5 md:p-6 w-full space-y-5">
      {/* Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-bold text-slate-900 dark:text-white tracking-tight">
              Daftar Petugas
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 rounded-full shadow-2xs tabular-nums">
              {pagination.total || petugasList.length} Petugas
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
              onChange={handleUnitChange}
              className="pl-8 pr-7 py-1.5 text-[12px] rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none shadow-2xs transition-all"
            >
              <option value="all">Semua Unit Bank Sampah</option>
              {safeUnits.map((u) => (
                <option key={u.id_unit || u.id} value={u.id_unit || u.id}>
                  {u.nama_unit}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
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
      {isLoading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
          <div className="h-9 bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200/70 dark:border-slate-800" />
          <div className="p-4 space-y-2.5 animate-pulse">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="h-11 bg-slate-100 dark:bg-slate-800/60 rounded-lg"
              />
            ))}
          </div>
        </div>
      ) : petugasList.length === 0 ? (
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
        <div
          className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs transition-opacity duration-200 ${
            isFetching ? "opacity-65" : "opacity-100"
          }`}
        >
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
                {petugasList.map((petugas, index) => (
                  <tr
                    key={petugas.id_user}
                    className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap text-[12px] text-slate-400 tabular-nums">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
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
                          type="button"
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
                          type="button"
                          onClick={() => openConfirm("reset", petugas)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-950/50 transition-colors"
                          title="Reset PIN"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>

                        {petugas.is_blocked && (
                          <button
                            type="button"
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
          {pagination.total > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <p className="text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                Halaman{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {currentPage}
                </span>{" "}
                dari{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {pagination.totalPages}
                </span>
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1 || isFetching}
                  className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  disabled={currentPage >= pagination.totalPages || isFetching}
                  className="p-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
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
          if (shouldRefresh) {
            queryClient.invalidateQueries({ queryKey: ["admin-petugas"] });
          }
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
                type="button"
                disabled={moderationMutation.isPending}
                onClick={() => setConfirmAction(null)}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={moderationMutation.isPending}
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-[12px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium transition-colors disabled:opacity-40"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={moderationMutation.isPending}
                onClick={executeAction}
                className={`flex-1 py-2 px-3 rounded-lg text-[12px] text-white font-medium transition-colors disabled:opacity-60 ${
                  confirmAction.type === "reset"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {moderationMutation.isPending
                  ? "Memproses..."
                  : confirmAction.type === "reset"
                  ? "Ya, Reset PIN"
                  : "Ya, Buka Blokir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}