"use client";

import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Receipt,
  XCircle,
  Ban,
  LockKeyhole,
} from "lucide-react";

const JenisMetodeCell = ({ jenis, metode, isBatal }) => {
  if (isBatal) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-red-200/80 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-[11px] font-medium text-red-600 dark:text-red-400">
        <XCircle className="w-3 h-3 shrink-0" />
        Dibatalkan
      </span>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {jenis === "SETOR" ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <TrendingUp className="w-3 h-3 shrink-0" />
          Setor
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          <TrendingDown className="w-3 h-3 shrink-0" />
          Tarik
        </span>
      )}

      {jenis === "SETOR" && metode && (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 pl-0.5">
          {metode === "TABUNG" ? (
            <>
              <Wallet className="w-2.5 h-2.5 text-sky-600 dark:text-sky-400 shrink-0" />
              Tabung
            </>
          ) : (
            <>
              <TrendingDown className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
              Jual Langsung
            </>
          )}
        </span>
      )}
    </div>
  );
};

function TableSkeleton({ rows = 6 }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              {[
                "Transaksi",
                "Tipe",
                "Nasabah",
                "Rincian & Catatan",
                "Nominal",
                "Waktu & Petugas",
                "Aksi",
              ].map((h, i) => (
                <th
                  key={h}
                  className={`px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${
                    i >= 4 ? "text-right" : ""
                  }`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className="animate-pulse">
                <td className="px-3 py-2.5 space-y-1">
                  <div className="h-3 w-14 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-8 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3 py-2.5 space-y-1">
                  <div className="h-5 w-16 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-14 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3 py-2.5 space-y-1">
                  <div className="h-3.5 w-28 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-16 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3 py-2.5 space-y-1">
                  <div className="h-3.5 w-36 rounded bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-slate-800/60" />
                </td>
                <td className="px-3 py-2.5">
                  <div className="h-4 w-24 rounded bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                </td>
                <td className="px-3 py-2.5 space-y-1">
                  <div className="h-3 w-24 rounded bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                  <div className="h-2.5 w-16 rounded bg-slate-100 dark:bg-slate-800/60 ml-auto" />
                </td>
                <td className="px-3 py-2.5">
                  <div className="h-6 w-16 rounded-md bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function TransaksiTable({
  data,
  loading,
  isFetching = false,
  page = 1,
  pagination = { total: 0, limit: 10 },
  onPageChange,
  onOpenModal,
  onCancelTransaksi,
  formatRupiah,
  formatDate,
}) {
  const safeData = Array.isArray(data) ? data : [];
  const limit = Number(pagination?.limit) || 10;
  const total = Number(pagination?.total) || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (loading) {
    return <TableSkeleton rows={Math.min(limit, 8)} />;
  }

  if (safeData.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="py-14 px-4 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center mb-2.5">
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
            Tidak ada transaksi ditemukan
          </p>
          <p className="text-[12px] text-slate-400 mt-0.5 max-w-xs">
            Ubah kriteria pencarian atau rentang tanggal pada filter di atas untuk melihat riwayat transaksi.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-opacity ${
        isFetching ? "opacity-75" : "opacity-100"
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap w-[90px]">
                ID
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap w-[115px]">
                Tipe
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                Nasabah
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                Rincian & Catatan
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap text-right">
                Nominal
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap text-right">
                Waktu & Petugas
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap text-right w-[96px]">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {safeData.map((t, idx) => {
              const isBatal =
                t.status === "DIBATALKAN" || Boolean(t.alasan_batal);
              const subItems = Array.isArray(t.subItems) ? t.subItems : [];
              const rowKey = t.group_id || t.id_setor || t.id_tarik || idx;
              const nomorUrut = (page - 1) * limit + idx + 1;
              const catatan =
                t.jenis === "TARIK" ? t.catatan_tarik : t.catatan_petugas;

              return (
                <tr
                  key={rowKey}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* 1. Nomor & ID */}
                  <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                    <div className="flex flex-col items-start gap-0.5">
                      <span className="text-[11px] font-mono font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                        #{t.group_id || t.id_setor || t.id_tarik}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        No. {nomorUrut}
                      </span>
                    </div>
                  </td>

                  {/* 2. Tipe & Metode */}
                  <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                    <JenisMetodeCell
                      jenis={t.jenis}
                      metode={t.metode_bayar}
                      isBatal={isBatal}
                    />
                  </td>

                  {/* 3. Nasabah */}
                  <td className="px-3 py-2.5 align-middle max-w-[180px]">
                    <p
                      className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 truncate"
                      title={t.nasabah?.nama_lengkap}
                    >
                      {t.nasabah?.nama_lengkap || "-"}
                    </p>
                    {t.nasabah?.nickname && (
                      <p className="text-[11px] text-slate-400 truncate">
                        @{t.nasabah.nickname}
                      </p>
                    )}
                  </td>

                  {/* 4. Rincian & Catatan */}
                  <td className="px-3 py-2.5 align-middle max-w-[230px]">
                    {t.jenis === "SETOR" ? (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="text-[12px] font-medium text-slate-700 dark:text-slate-200 truncate max-w-[140px]"
                          title={subItems[0]?.nama_barang_snapshot}
                        >
                          {subItems[0]?.nama_barang_snapshot || "-"}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenModal?.(t)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100/80 transition tabular-nums shrink-0"
                        >
                          <Receipt className="w-2.5 h-2.5" />
                          {subItems.length} item
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <Wallet className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="text-[12px]">Penarikan Tunai</span>
                      </div>
                    )}

                    {/* Baris Catatan / Alasan Batal */}
                    {isBatal ? (
                      <p
                        className="text-[11px] text-red-600 dark:text-red-400 truncate mt-0.5"
                        title={`Batal: ${t.alasan_batal}`}
                      >
                        Batal: {t.alasan_batal}
                      </p>
                    ) : catatan ? (
                      <p
                        className="text-[11px] text-slate-400 dark:text-slate-400 truncate mt-0.5"
                        title={catatan}
                      >
                        {catatan}
                      </p>
                    ) : null}
                  </td>

                  {/* 5. Nominal */}
                  <td className="px-3 py-2.5 align-middle text-right whitespace-nowrap">
                    <p
                      className={`text-[12px] font-bold tabular-nums ${
                        isBatal
                          ? "text-slate-400 line-through"
                          : t.jenis === "TARIK"
                          ? "text-red-600 dark:text-red-400"
                          : t.metode_bayar === "TABUNG"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {t.jenis === "SETOR" ? "+" : "-"}
                      {formatRupiah(t.totalGroupRp)}
                    </p>
                  </td>

                  {/* 6. Waktu & Petugas */}
                  <td className="px-3 py-2.5 align-middle text-right whitespace-nowrap">
                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                      {formatDate(t.waktu)}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate max-w-[130px] ml-auto">
                      {t.petugas?.nama_lengkap || "-"}
                    </p>
                  </td>

                  {/* 7. Aksi Minimalis ala ExportButtons */}
                  <td className="px-3 py-2.5 align-middle text-right whitespace-nowrap">
                    {isBatal ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        <Ban className="w-3 h-3 shrink-0" />
                        <span>Batal</span>
                      </span>
                    ) : (
                      (() => {
                        const selisihJam =
                          (Date.now() - new Date(t.waktu).getTime()) / 36e5;

                        if (selisihJam > 24) {
                          return (
                            <span
                              title="Batas waktu pembatalan 24 jam telah berlalu"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500"
                            >
                              <LockKeyhole className="w-3 h-3 shrink-0" />
                              <span>Terkunci</span>
                            </span>
                          );
                        }

                        return (
                          <button
                            type="button"
                            onClick={() => onCancelTransaksi?.(t)}
                            title="Batalkan Transaksi"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50/70 hover:text-red-600 hover:border-red-200/80 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors shadow-2xs"
                          >
                            <XCircle className="w-3 h-3 text-red-500 dark:text-red-400 shrink-0" />
                            <span>Batal</span>
                          </button>
                        );
                      })()
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Halaman{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {page}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {totalPages}
          </span>
          <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
          <span>{total} transaksi</span>
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange?.((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || isFetching}
            aria-label="Halaman sebelumnya"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={() => onPageChange?.((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || isFetching}
            aria-label="Halaman berikutnya"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs"
          >
            Berikutnya
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}