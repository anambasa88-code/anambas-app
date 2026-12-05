"use client";

import { forwardRef, useImperativeHandle } from "react";
import { toast } from "sonner";

const LIST_KATEGORI = ["PLASTIK", "LOGAM", "KERTAS", "LAINNYA", "CAMPURAN"];

const formatIDR = (val) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(val) || 0);
};

const ExportDashboardPetugas = forwardRef(
  ({ data = {}, startDate, endDate, category, unitName = "BANK SAMPAH" }, ref) => {
    const sampahList = Array.isArray(data?.sampah_terkumpul)
      ? data.sampah_terkumpul
      : [];

    const filteredSampah =
      category && category !== "SEMUA"
        ? sampahList.filter((item) => item.kategori_utama === category)
        : sampahList;

    useImperativeHandle(ref, () => ({
      // === MESIN EXCEL (ON-DEMAND DYNAMIC IMPORT) ===
      async generateExcel() {
        const toastId = toast.loading("Menyiapkan file Excel...");
        try {
          // Library xlsx hanya diunduh saat tombol Export Excel diklik
          const XLSX = await import("xlsx");

          const rows = [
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
              item.nama_sampah || "-",
              item.kategori_utama || "LAINNYA",
              Number((Number(item.total_berat) || 0).toFixed(2)),
              Number(item.total_transaksi) || 0,
            ]);
          });

          const ws = XLSX.utils.aoa_to_sheet(rows);

          // Atur lebar kolom otomatis berdasarkan header tabel detail
          const colWidths = rows[headerRowIndex].map((_, colIndex) => {
            const maxLength = rows.reduce((max, row) => {
              const cellValue =
                row[colIndex] !== undefined && row[colIndex] !== null
                  ? row[colIndex].toString()
                  : "";
              return Math.max(max, cellValue.length);
            }, 10);
            return { wch: Math.min(maxLength + 3, 45) };
          });
          ws["!cols"] = colWidths;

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

      // === MESIN PDF (ON-DEMAND DYNAMIC IMPORT) ===
      async generatePDF() {
        const toastId = toast.loading("Menyiapkan dokumen PDF...");
        try {
          // Library jsPDF & autoTable hanya diunduh saat tombol Export PDF diklik
          const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import("jspdf"),
            import("jspdf-autotable"),
          ]);

          const doc = new jsPDF();
          doc.setFontSize(16);
          doc.setTextColor(5, 150, 105); // Emerald 600
          doc.text(`LAPORAN OPERASIONAL ${unitName}`, 14, 20);

          doc.setFontSize(10);
          doc.setTextColor(100, 116, 139); // Slate 500
          doc.text(
            `Periode: ${startDate || "Semua"} s/d ${endDate || "Sekarang"}`,
            14,
            28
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
            startY: doc.lastAutoTable.finalY + 10,
            head: [["Kategori Utama", "Berat", "Satuan"]],
            body: LIST_KATEGORI.map((kat) => [
              kat,
              (data?.per_kategori?.[kat] || 0).toFixed(2),
              "kg",
            ]),
            theme: "grid",
            headStyles: { fillColor: [51, 65, 85] }, // Slate 700
          });

          doc.setFontSize(11);
          doc.setTextColor(15, 23, 42); // Slate 900
          doc.text(
            "Detail Sampah Terkumpul:",
            14,
            doc.lastAutoTable.finalY + 12
          );

          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 17,
            head: [["No", "Nama Sampah", "Kategori", "Berat (kg)", "Transaksi"]],
            body:
              filteredSampah.length > 0
                ? filteredSampah.map((item, idx) => [
                    idx + 1,
                    item.nama_sampah || "-",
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
  }
);

ExportDashboardPetugas.displayName = "ExportDashboardPetugas";
export default ExportDashboardPetugas;