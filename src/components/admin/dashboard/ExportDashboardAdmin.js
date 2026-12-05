"use client";

import { forwardRef, useImperativeHandle } from "react";
import { toast } from "sonner";

const ExportDashboardAdmin = forwardRef(
  ({ data, filters = {}, activeTab = "SEMUA" }, ref) => {
    const formatIDR = (val) => {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
      }).format(Number(val) || 0);
    };

    const getPeriodeLabel = () => {
      if (filters.mode === "MONTH") {
        if (!filters.startMonth && !filters.endMonth)
          return "Semua Periode (Bulanan)";
        return `${filters.startMonth || "Awal"} s/d ${
          filters.endMonth || "Sekarang"
        }`;
      }
      if (!filters.startDate && !filters.endDate) return "Semua Periode";
      return `${filters.startDate || "Awal"} s/d ${
        filters.endDate || "Sekarang"
      }`;
    };

    const getTanggalCetak = () => {
      return new Date().toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    const LIST_KATEGORI = ["PLASTIK", "LOGAM", "KERTAS", "LAINNYA", "CAMPURAN"];
    const gData = data?.global || {};
    const unitList = Array.isArray(data?.per_unit) ? data.per_unit : [];
    const allSampah = Array.isArray(gData.sampah_terkumpul)
      ? gData.sampah_terkumpul
      : [];

    const filteredSampah = allSampah.filter(
      (item) => activeTab === "SEMUA" || item.kategori_utama === activeTab
    );

    useImperativeHandle(ref, () => ({
      async generateExcel() {
        const toastId = toast.loading("Menyiapkan file Excel...");
        try {
          const XLSX = await import("xlsx");

          const periodeStr = getPeriodeLabel();
          const rows = [
            ["LAPORAN EKSEKUTIF BANK SAMPAH DIGITAL ANAMBAS"],
            [`Periode Laporan : ${periodeStr}`],
            [`Filter Kategori : ${activeTab}`],
            [`Dicetak Pada    : ${getTanggalCetak()} WIB`],
            [],
            ["1. RINGKASAN STATISTIK GLOBAL", "NILAI", "SATUAN"],
            ["Total Nasabah Terdaftar", gData.total_nasabah || 0, "Orang"],
            [
              "Nasabah Laki-laki",
              gData.gender_breakdown?.LAKI_LAKI?.jumlah || 0,
              `${gData.gender_breakdown?.LAKI_LAKI?.persen || 0}%`,
            ],
            [
              "Nasabah Perempuan",
              gData.gender_breakdown?.PEREMPUAN?.jumlah || 0,
              `${gData.gender_breakdown?.PEREMPUAN?.persen || 0}%`,
            ],
            [
              "Total Berat Sampah Global",
              Number((gData.total_kg || 0).toFixed(2)),
              "Kg",
            ],
            ["Total Nilai Setoran Sampah", Number(gData.total_rp || 0), "IDR"],
            [
              "Total Penarikan Nasabah",
              Number(gData.total_penarikan_rp || 0),
              "IDR",
            ],
            ["Saldo Aktif Nasabah", Number(gData.saldo_aktif || 0), "IDR"],
            [],
            ["2. DISTRIBUSI BERAT PER KATEGORI", "BERAT (KG)", "SATUAN"],
          ];

          LIST_KATEGORI.forEach((kat) => {
            rows.push([
              kat,
              Number((gData.per_kategori?.[kat] || 0).toFixed(2)),
              "Kg",
            ]);
          });

          rows.push([], ["3. REKAPITULASI PER UNIT BANK SAMPAH"]);
          rows.push([
            "No",
            "Nama Unit",
            "Total Berat (Kg)",
            "Total Nilai (IDR)",
            "Jumlah Nasabah",
          ]);

          unitList.forEach((u, idx) => {
            rows.push([
              idx + 1,
              u.nama_unit || "-",
              Number((Number(u.total_kg) || 0).toFixed(2)),
              Number(u.total_rp || 0),
              Number(u.total_nasabah || 0),
            ]);
          });

          rows.push([], [`4. DETAIL JENIS SAMPAH TERKUMPUL (${activeTab})`]);
          rows.push([
            "No",
            "Nama Sampah",
            "Kategori",
            "Total Berat (Kg)",
            "Jumlah Transaksi",
          ]);

          filteredSampah.forEach((item, idx) => {
            rows.push([
              idx + 1,
              item.nama_sampah,
              item.kategori_utama || "LAINNYA",
              Number((Number(item.total_berat) || 0).toFixed(2)),
              Number(item.total_transaksi || 0),
            ]);
          });

          const ws = XLSX.utils.aoa_to_sheet(rows);
          ws["!cols"] = [
            { wch: 36 },
            { wch: 28 },
            { wch: 18 },
            { wch: 22 },
            { wch: 18 },
          ];

          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Laporan_Eksekutif");
          const timestamp = new Date().toISOString().slice(0, 10);
          XLSX.writeFile(wb, `Laporan_Bank_Sampah_Anambas_${timestamp}.xlsx`);

          toast.success("Laporan Excel berhasil diunduh", { id: toastId });
        } catch (err) {
          console.error(err);
          toast.error("Gagal membuat file Excel", { id: toastId });
        }
      },

      async generatePDF() {
        const toastId = toast.loading("Menyiapkan dokumen PDF...");
        try {
          const [{ default: jsPDF }, { default: autoTable }] =
            await Promise.all([import("jspdf"), import("jspdf-autotable")]);

          const doc = new jsPDF();
          const emeraldPrimary = [5, 150, 105]; // Emerald-600
          const slateDark = [30, 41, 59]; // Slate-800

          // Kop Header Dokumen
          doc.setFillColor(...emeraldPrimary);
          doc.rect(0, 0, 210, 28, "F");

          doc.setFont("helvetica", "bold");
          doc.setFontSize(14);
          doc.setTextColor(255, 255, 255);
          doc.text("BANK SAMPAH DIGITAL ANAMBAS", 14, 12);

          doc.setFont("helvetica", "normal");
          doc.setFontSize(9.5);
          doc.setTextColor(236, 253, 245);
          doc.text(
            "Laporan Eksekutif Monitoring & Rekapitulasi Seluruh Unit",
            14,
            19
          );

          // Metadata Filter
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`Periode: ${getPeriodeLabel()}`, 14, 35);
          doc.text(`Kategori: ${activeTab}`, 14, 40);
          doc.text(`Dicetak: ${getTanggalCetak()} WIB`, 196, 35, {
            align: "right",
          });

          // Tabel 1: Statistik Utama Global
          autoTable(doc, {
            startY: 45,
            head: [["Indikator Statistik Global", "Nilai", "Keterangan"]],
            body: [
              ["Total Nasabah Terdaftar", gData.total_nasabah || 0, "Orang"],
              [
                "Komposisi Gender (L / P)",
                `${gData.gender_breakdown?.LAKI_LAKI?.jumlah || 0} / ${
                  gData.gender_breakdown?.PEREMPUAN?.jumlah || 0
                }`,
                `${gData.gender_breakdown?.LAKI_LAKI?.persen || 0}% L  |  ${
                  gData.gender_breakdown?.PEREMPUAN?.persen || 0
                }% P`,
              ],
              [
                "Total Berat Sampah Global",
                `${(gData.total_kg || 0).toFixed(2)} Kg`,
                "Akumulasi Setoran",
              ],
              [
                "Total Perputaran Uang",
                formatIDR(gData.total_rp),
                "Nilai Setoran",
              ],
              [
                "Total Penarikan Dana",
                formatIDR(gData.total_penarikan_rp),
                "Dana Keluar",
              ],
              [
                "Saldo Aktif Nasabah",
                formatIDR(gData.saldo_aktif),
                "Sisa Saldo Sistem",
              ],
            ],
            theme: "striped",
            styles: { fontSize: 8.5, cellPadding: 2.5 },
            headStyles: { fillColor: emeraldPrimary, fontStyle: "bold" },
            columnStyles: {
              1: { fontStyle: "bold", halign: "right" },
              2: { textColor: [100, 116, 139] },
            },
          });

          // Tabel 2: Distribusi Kategori
          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 8,
            head: [["Kategori Utama", "Total Berat (Kg)", "Proporsi"]],
            body: LIST_KATEGORI.map((kat) => {
              const beratKat = Number(gData.per_kategori?.[kat] || 0);
              const totalKg = Number(gData.total_kg || 0);
              const persen =
                totalKg > 0 ? ((beratKat / totalKg) * 100).toFixed(1) : "0.0";
              return [kat, `${beratKat.toFixed(2)} Kg`, `${persen}%`];
            }),
            theme: "grid",
            styles: { fontSize: 8.5, cellPadding: 2.5 },
            headStyles: { fillColor: slateDark, fontStyle: "bold" },
            columnStyles: {
              1: { halign: "right", fontStyle: "bold" },
              2: { halign: "right" },
            },
          });

          // Tabel 3: Rekapitulasi Per Unit
          if (unitList.length > 0) {
            autoTable(doc, {
              startY: doc.lastAutoTable.finalY + 8,
              head: [
                [
                  "No",
                  "Nama Unit Bank Sampah",
                  "Berat (Kg)",
                  "Nilai Setoran",
                  "Nasabah",
                ],
              ],
              body: unitList.map((u, idx) => [
                idx + 1,
                u.nama_unit || "-",
                `${(Number(u.total_kg) || 0).toFixed(2)} Kg`,
                formatIDR(u.total_rp),
                `${u.total_nasabah || 0} Org`,
              ]),
              theme: "grid",
              styles: { fontSize: 8, cellPadding: 2.5 },
              headStyles: { fillColor: slateDark, fontStyle: "bold" },
              columnStyles: {
                0: { halign: "center", cellWidth: 12 },
                2: { halign: "right" },
                3: { halign: "right", fontStyle: "bold" },
                4: { halign: "right" },
              },
            });
          }

          // Tabel 4: Detail Sampah Terkumpul
          autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 8,
            head: [
              ["No", "Jenis Sampah", "Kategori", "Total Berat", "Transaksi"],
            ],
            body: filteredSampah.map((item, idx) => [
              idx + 1,
              item.nama_sampah,
              item.kategori_utama || "LAINNYA",
              `${(Number(item.total_berat) || 0).toFixed(2)} Kg`,
              `${item.total_transaksi || 0}x`,
            ]),
            theme: "grid",
            styles: { fontSize: 8, cellPadding: 2.5 },
            headStyles: { fillColor: emeraldPrimary, fontStyle: "bold" },
            columnStyles: {
              0: { halign: "center", cellWidth: 12 },
              3: { halign: "right", fontStyle: "bold" },
              4: { halign: "right" },
            },
          });

          // Footer Nomor Halaman di setiap lembar PDF
          const pageCount = doc.internal.getNumberOfPages();
          for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(148, 163, 184);
            doc.text(
              `Dokumen Resmi Sistem Bank Sampah Digital Anambas  |  Halaman ${i} dari ${pageCount}`,
              105,
              290,
              { align: "center" }
            );
          }

          const timestamp = new Date().toISOString().slice(0, 10);
          doc.save(`Laporan_Bank_Sampah_Anambas_${timestamp}.pdf`);

          toast.success("Laporan PDF berhasil diunduh", { id: toastId });
        } catch (err) {
          console.error(err);
          toast.error("Gagal membuat file PDF", { id: toastId });
        }
      },
    }));

    return null;
  }
);

ExportDashboardAdmin.displayName = "ExportDashboardAdmin";
export default ExportDashboardAdmin;