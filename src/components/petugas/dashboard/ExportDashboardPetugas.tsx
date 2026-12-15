"use client";

import { forwardRef, useImperativeHandle } from "react";
import { toast } from "sonner";

const LIST_KATEGORI = ["PLASTIK", "LOGAM", "KERTAS", "LAINNYA", "CAMPURAN"];

export interface ExportDashboardHandle {
  generateExcel: () => Promise<void>;
  generatePDF: () => Promise<void>;
}

interface ExportDashboardPetugasProps {
  data?: {
    total_nasabah?: number;
    gender_breakdown?: {
      LAKI_LAKI?: { jumlah?: number; persen?: number };
      PEREMPUAN?: { jumlah?: number; persen?: number };
    };
    total_kg?: number;
    total_rp?: number;
    per_kategori?: Record<string, number>;
    sampah_terkumpul?: Array<{
      nama_sampah?: string;
      nama_barang?: string;
      kategori_utama?: string;
      total_berat?: number;
      total_transaksi?: number;
    }>;
  };
  startDate?: string;
  endDate?: string;
  category?: string;
  unitName?: string;
}

const formatIDR = (val: unknown) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(val) || 0);

const ExportDashboardPetugas = forwardRef<
  ExportDashboardHandle,
  ExportDashboardPetugasProps
>(
  (
    { data = {}, startDate, endDate, category, unitName = "BANK SAMPAH" },
    ref,
  ) => {
    const sampahList = Array.isArray(data?.sampah_terkumpul)
      ? data.sampah_terkumpul
      : [];

    const filteredSampah =
      category && category !== "SEMUA"
        ? sampahList.filter((item) => item.kategori_utama === category)
        : sampahList;

    useImperativeHandle(ref, () => ({
      async generateExcel() {
        const toastId = toast.loading("Menyiapkan file Excel...");
        try {
          // On-demand dynamic import agar bundle awal halaman tetap ringan
          const XLSX = await import("xlsx");

          const rows: (string | number)[][] = [
            [`LAPORAN OPERASIONAL ${unitName}`],
            [`Periode: ${startDate || "Semua"} s/d ${endDate || "Sekarang"}`],
            [`Kategori Filter: ${category || "SEMUA"}`],
            [],
            ["RINGKASAN STATISTIK"],
            ["Total Nasabah", data?.total_nasabah || 0, "Orang"],
            [
              "Laki-laki",
              data?.gender_breakdown?.LAKI_LAKI?.jumlah || 0,
              `${data?.gender_breakdown?.LAKI_LAKI?.persen || 0}%`,
            ],
            [
              "Perempuan",
              data?.gender_breakdown?.PEREMPUAN?.jumlah || 0,
              `${data?.gender_breakdown?.PEREMPUAN?.persen || 0}%`,
            ],
            ["Total Berat", Number((data?.total_kg || 0).toFixed(2)), "kg"],
            ["Total Perputaran", Number(data?.total_rp || 0), "IDR"],
            [],
            ["DISTRIBUSI PER KATEGORI"],
          ];

          LIST_KATEGORI.forEach((kat) => {
            rows.push([
              kat,
              Number((data?.per_kategori?.[kat] || 0).toFixed(2)),
              "kg",
            ]);
          });

          rows.push([], ["DETAIL DATA SAMPAH TERKUMPUL"]);
          const headerRowIndex = rows.length;
          rows.push([
            "No",
            "Nama Sampah",
            "Kategori",
            "Total Berat (kg)",
            "Total Transaksi",
          ]);

          filteredSampah.forEach((item, idx) => {
            rows.push([
              idx + 1,
              item.nama_sampah || item.nama_barang || "-",
              item.kategori_utama || "LAINNYA",
              Number((Number(item.total_berat) || 0).toFixed(2)),
              Number(item.total_transaksi) || 0,
            ]);
          });

          const ws = XLSX.utils.aoa_to_sheet(rows);

          ws["!cols"] = rows[headerRowIndex].map((_, colIndex) => {
            const maxLength = rows.reduce((max, row) => {
              const cellValue =
                row[colIndex] !== undefined && row[colIndex] !== null
                  ? row[colIndex].toString()
                  : "";
              return Math.max(max, cellValue.length);
            }, 10);
            return { wch: Math.min(maxLength + 3, 45) };
          });

          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Laporan_Bank_Sampah");

          const safeUnit = unitName.replace(/\s+/g, "_");
          XLSX.writeFile(wb, `Laporan_${safeUnit}_${Date.now()}.xlsx`);

          toast.success("File Excel berhasil diunduh", { id: toastId });
        } catch (err) {
          console.error("Gagal export Excel:", err);
          toast.error("Gagal membuat file Excel", { id: toastId });
        }
      },

      async generatePDF() {
        const toastId = toast.loading("Menyiapkan dokumen PDF...");
        try {
          const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import("jspdf"),
            import("jspdf-autotable"),
          ]);

          const doc = new jsPDF() as InstanceType<typeof jsPDF> & {
            lastAutoTable?: { finalY: number };
          };

          doc.setFontSize(16);
          doc.setTextColor(5, 150, 105);
          doc.text(`LAPORAN OPERASIONAL ${unitName}`, 14, 20);

          doc.setFontSize(10);
          doc.setTextColor(100, 116, 139);
          doc.text(
            `Periode: ${startDate || "Semua"} s/d ${endDate || "Sekarang"}`,
            14,
            28,
          );
          doc.text(`Kategori Filter: ${category || "SEMUA"}`, 14, 34);

          autoTable(doc, {
            startY: 40,
            head: [["Statistik Utama", "Nilai", "Satuan"]],
            body: [
              ["Total Nasabah", data?.total_nasabah || 0, "Orang"],
              [
                "Laki-laki",
                data?.gender_breakdown?.LAKI_LAKI?.jumlah || 0,
                `${data?.gender_breakdown?.LAKI_LAKI?.persen || 0}%`,
              ],
              [
                "Perempuan",
                data?.gender_breakdown?.PEREMPUAN?.jumlah || 0,
                `${data?.gender_breakdown?.PEREMPUAN?.persen || 0}%`,
              ],
              ["Total Berat Sampah", (data?.total_kg || 0).toFixed(2), "kg"],
              ["Total Perputaran Uang", formatIDR(data?.total_rp), ""],
            ],
            theme: "striped",
            headStyles: { fillColor: [5, 150, 105] },
          });

          autoTable(doc, {
            startY: (doc.lastAutoTable?.finalY ?? 80) + 10,
            head: [["Kategori Utama", "Berat", "Satuan"]],
            body: LIST_KATEGORI.map((kat) => [
              kat,
              (data?.per_kategori?.[kat] || 0).toFixed(2),
              "kg",
            ]),
            theme: "grid",
            headStyles: { fillColor: [51, 65, 85] },
          });

          doc.setFontSize(11);
          doc.setTextColor(15, 23, 42);
          doc.text(
            "Detail Sampah Terkumpul:",
            14,
            (doc.lastAutoTable?.finalY ?? 130) + 12,
          );

          autoTable(doc, {
            startY: (doc.lastAutoTable?.finalY ?? 130) + 17,
            head: [["No", "Nama Sampah", "Kategori", "Berat (kg)", "Transaksi"]],
            body:
              filteredSampah.length > 0
                ? filteredSampah.map((item, idx) => [
                    idx + 1,
                    item.nama_sampah || item.nama_barang || "-",
                    item.kategori_utama || "LAINNYA",
                    (Number(item.total_berat) || 0).toFixed(2),
                    item.total_transaksi || 0,
                  ])
                : [["-", "Tidak ada data sampah pada periode ini", "-", "-", "-"]],
            theme: "grid",
            styles: { fontSize: 8 },
            headStyles: { fillColor: [15, 23, 42] },
          });

          const safeUnit = unitName.replace(/\s+/g, "_");
          doc.save(`Laporan_Lengkap_${safeUnit}.pdf`);

          toast.success("Dokumen PDF berhasil diunduh", { id: toastId });
        } catch (err) {
          console.error("Gagal export PDF:", err);
          toast.error("Gagal membuat dokumen PDF", { id: toastId });
        }
      },
    }));

    return null;
  },
);

ExportDashboardPetugas.displayName = "ExportDashboardPetugas";
export default ExportDashboardPetugas;
