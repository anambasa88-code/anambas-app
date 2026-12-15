"use client";

import { forwardRef, useImperativeHandle } from "react";
import { toast } from "sonner";
import { formatWaktuWIB } from "@/utils/date-utils";
import type { DetailTransaksiItem, NasabahItem } from "@/types/nasabah";

export interface ExportDetailHandle {
  generateExcel: () => Promise<void>;
  generatePDF: () => Promise<void>;
}

interface ExportDetailNasabahProps {
  nasabah: NasabahItem | null;
  data: DetailTransaksiItem[];
  filter: string;
}

const formatIDR = (val: unknown) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(val) || 0);

const ExportDetailNasabah = forwardRef<
  ExportDetailHandle,
  ExportDetailNasabahProps
>(({ nasabah, data, filter }, ref) => {
  useImperativeHandle(ref, () => ({
    async generateExcel() {
      if (!nasabah) return;
      const toastId = toast.loading("Menyiapkan file Excel...");
      try {
        const XLSX = await import("xlsx");

        const rows: (string | number)[][] = [
          ["LAPORAN DETAIL NASABAH"],
          ["Nama Lengkap", nasabah.nama_lengkap],
          ["Nickname", nasabah.nickname || "-"],
          ["NIK", nasabah.nik || "-"],
          ["Alamat", nasabah.alamat || "-"],
          ["Saldo Saat Ini", formatIDR(nasabah.total_saldo)],
          [],
          ["RIWAYAT TRANSAKSI", `Filter: ${filter}`],
          [
            "No",
            "Tanggal",
            "Jenis",
            "Detail Barang/Tipe",
            "Berat (kg)",
            "Harga/kg",
            "Total/Jumlah",
            "Catatan",
          ],
        ];

        data.forEach((item, idx) => {
          rows.push([
            idx + 1,
            formatWaktuWIB(item.waktu),
            item.jenis,
            item.jenis === "SETOR"
              ? item.barang?.nama || "-"
              : "Penarikan Saldo",
            item.jenis === "SETOR" ? Number(item.berat || 0) : "-",
            item.jenis === "SETOR" ? Number(item.harga_per_kg || 0) : "-",
            item.jenis === "SETOR"
              ? Number(item.total_rp || 0)
              : Number(item.jumlah ?? item.jumlah_tarik ?? 0),
            (item.jenis === "SETOR"
              ? item.catatan_petugas
              : item.catatan_tarik) || "-",
          ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Detail Nasabah");
        const safeName = (
          nasabah.nickname ||
          nasabah.nama_lengkap ||
          "Nasabah"
        ).replace(/\s+/g, "_");
        XLSX.writeFile(wb, `Detail_Nasabah_${safeName}.xlsx`);

        toast.success("File Excel berhasil diunduh", { id: toastId });
      } catch (err) {
        console.error("Gagal export Excel detail nasabah:", err);
        toast.error("Gagal membuat file Excel", { id: toastId });
      }
    },

    async generatePDF() {
      if (!nasabah) return;
      const toastId = toast.loading("Menyiapkan dokumen PDF...");
      try {
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
          import("jspdf"),
          import("jspdf-autotable"),
        ]);

        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.setTextColor(22, 163, 74);
        doc.text("LAPORAN TRANSAKSI NASABAH", 14, 20);

        doc.setFontSize(10);
        doc.setTextColor(0);
        doc.text(
          `Nama: ${nasabah.nama_lengkap}${nasabah.nickname ? ` (${nasabah.nickname})` : ""}`,
          14,
          30,
        );
        doc.text(`NIK: ${nasabah.nik || "-"}`, 14, 35);
        doc.text(`Alamat: ${nasabah.alamat || "-"}`, 14, 40);
        doc.text(`Saldo Saat Ini: ${formatIDR(nasabah.total_saldo)}`, 14, 45);

        autoTable(doc, {
          startY: 55,
          head: [["Tanggal", "Jenis", "Detail", "Berat", "Total", "Catatan"]],
          body: data.map((item) => [
            formatWaktuWIB(item.waktu),
            item.jenis,
            item.jenis === "SETOR"
              ? `${item.barang?.nama || "-"}\n(${item.barang?.tipe || "-"})`
              : "Tarik Saldo",
            item.jenis === "SETOR" ? `${item.berat || 0} kg` : "-",
            formatIDR(
              item.jenis === "SETOR"
                ? item.total_rp
                : (item.jumlah ?? item.jumlah_tarik),
            ),
            (item.jenis === "SETOR"
              ? item.catatan_petugas
              : item.catatan_tarik) || "-",
          ]),
          theme: "grid",
          headStyles: { fillColor: [22, 163, 74] },
          styles: { fontSize: 8 },
        });

        const safeName = (
          nasabah.nickname ||
          nasabah.nama_lengkap ||
          "Nasabah"
        ).replace(/\s+/g, "_");
        doc.save(`Transaksi_${safeName}.pdf`);

        toast.success("Dokumen PDF berhasil diunduh", { id: toastId });
      } catch (err) {
        console.error("Gagal export PDF detail nasabah:", err);
        toast.error("Gagal membuat dokumen PDF", { id: toastId });
      }
    },
  }));

  return null;
});

ExportDetailNasabah.displayName = "ExportDetailNasabah";
export default ExportDetailNasabah;
