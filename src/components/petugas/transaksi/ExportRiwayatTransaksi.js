"use client";

import { forwardRef, useImperativeHandle } from "react";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
});

const formatIDR = (val) => idrFormatter.format(val || 0);

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const ExportRiwayatTransaksi = forwardRef(
  ({ data, filters = {}, unitName = "" }, ref) => {
    useImperativeHandle(ref, () => ({
      // EXPORT EXCEL (Dynamic Import - dimuat hanya saat diklik)
      async generateExcel() {
        const XLSX = await import("xlsx");
        const safeData = Array.isArray(data) ? data : [];

        const rows = safeData.map((t, idx) => {
          const subItems = Array.isArray(t.subItems) ? t.subItems : [];
          const detail =
            t.jenis === "SETOR"
              ? subItems
                  .map((item) => item.nama_barang_snapshot)
                  .filter(Boolean)
                  .join(", ") || "-"
              : "Penarikan Tunai";

          const catatan =
            t.jenis === "TARIK"
              ? t.catatan_tarik || "-"
              : t.catatan_petugas || "-";

          return [
            idx + 1,
            t.group_id || t.id_setor || t.id_tarik || "-",
            t.jenis || "-",
            t.jenis === "SETOR" ? t.metode_bayar || "-" : "-",
            t.nasabah?.nama_lengkap || "-",
            detail,
            catatan,
            formatIDR(t.totalGroupRp),
            formatDate(t.waktu),
            t.petugas?.nama_lengkap || "-",
          ];
        });

        const ws = XLSX.utils.aoa_to_sheet([
          [`RIWAYAT TRANSAKSI ${unitName}`],
          [
            `Periode : ${filters.startDate || "Semua"} - ${
              filters.endDate || "Semua"
            }`,
          ],
          [`Tipe : ${filters.tipe || "ALL"}`],
          [],
          [
            "No",
            "ID",
            "Jenis",
            "Metode",
            "Nasabah",
            "Detail",
            "Catatan",
            "Nominal",
            "Waktu",
            "Petugas",
          ],
          ...rows,
        ]);

        ws["!cols"] = [
          { wch: 6 },
          { wch: 18 },
          { wch: 12 },
          { wch: 15 },
          { wch: 25 },
          { wch: 30 },
          { wch: 25 },
          { wch: 18 },
          { wch: 20 },
          { wch: 20 },
        ];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Riwayat Transaksi");
        XLSX.writeFile(wb, `Riwayat_Transaksi_${Date.now()}.xlsx`);
      },

      // EXPORT PDF (Dynamic Import - dimuat hanya saat diklik)
      async generatePDF() {
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
          import("jspdf"),
          import("jspdf-autotable"),
        ]);

        const safeData = Array.isArray(data) ? data : [];
        const doc = new jsPDF("l", "mm", "a4");

        doc.setFontSize(16);
        doc.text(`RIWAYAT TRANSAKSI ${unitName}`, 14, 15);

        doc.setFontSize(10);
        doc.text(
          `Filter Periode: ${filters.startDate || "Semua"} s/d ${
            filters.endDate || "Semua"
          }`,
          14,
          22
        );
        doc.text(`Tipe: ${filters.tipe || "ALL"}`, 14, 27);

        autoTable(doc, {
          startY: 32,
          head: [
            [
              "No",
              "ID",
              "Tipe",
              "Nasabah",
              "Detail",
              "Berat",
              "Total",
              "Waktu",
            ],
          ],
          body: safeData.map((t, idx) => {
            const subItems = Array.isArray(t.subItems) ? t.subItems : [];
            const totalBerat = subItems.reduce(
              (a, b) => a + Number(b.berat || 0),
              0
            );

            return [
              idx + 1,
              t.group_id || t.id_setor || t.id_tarik || "-",
              t.jenis || "-",
              t.nasabah?.nama_lengkap || "-",
              t.jenis === "SETOR"
                ? subItems
                    .map((i) => i.nama_barang_snapshot)
                    .filter(Boolean)
                    .join(", ") || "-"
                : "Penarikan Tunai",
              t.jenis === "SETOR"
                ? `${totalBerat.toLocaleString("id-ID")} kg`
                : "-",
              formatIDR(t.totalGroupRp),
              formatDate(t.waktu),
            ];
          }),
          theme: "grid",
          headStyles: { fillColor: [22, 163, 74] },
          styles: { fontSize: 8 },
        });

        doc.save(`Riwayat_Transaksi_${Date.now()}.pdf`);
      },
    }));

    return null;
  }
);

ExportRiwayatTransaksi.displayName = "ExportRiwayatTransaksi";
export default ExportRiwayatTransaksi;