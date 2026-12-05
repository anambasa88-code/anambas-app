"use client";

import { useState } from "react";
import {
  Home,
  Users,
  CheckCircle2,
  Scale,
  PenTool,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SOP_STEPS = [
  {
    id: 1,
    code: "01",
    icon: Home,
    title: "Persiapan di Rumah",
    summary:
      "Pemilahan mandiri oleh nasabah sebelum penyetoran agar material bersih, kering, dan bernilai jual optimal.",
    meta: [
      { label: "Estimasi", value: "10–15 menit" },
      { label: "Lokasi", value: "Mandiri di rumah" },
    ],
    points: [
      "Pisahkan sampah menjadi 4 kategori utama: Kertas, Plastik, Logam, dan Lainnya.",
      "Terapkan prinsip 3M (Membersihkan, Mengeringkan, Mengosongkan) pada botol maupun kaleng dari sisa cairan.",
      "Pastikan kardus dan kertas dalam keadaan kering, bebas minyak, serta dilipat pipih agar hemat ruang.",
      "Gunakan wadah atau kantong terpisah agar kategori material tidak tercampur kembali.",
    ],
  },
  {
    id: 2,
    code: "02",
    icon: Users,
    title: "Kedatangan & Penerimaan",
    summary:
      "Nasabah mendatangi unit layanan Bank Sampah atau jadwal jemput keliling untuk registrasi penyetoran.",
    meta: [
      { label: "Durasi", value: "5–10 menit" },
      { label: "Layanan", value: "Petugas unit" },
    ],
    points: [
      "Kunjungi unit Bank Sampah setempat sesuai jadwal operasional yang berlaku.",
      "Tunjukkan nomor rekening/akun nasabah terdaftar atau lakukan pendaftaran nasabah baru di tempat.",
      "Petugas penerima mengarahkan material bawaan ke meja pemeriksaan awal.",
    ],
  },
  {
    id: 3,
    code: "03",
    icon: CheckCircle2,
    title: "Pemeriksaan & Sortir Akhir",
    summary:
      "Validasi kualitas dan kebersihan material oleh petugas sebelum masuk ke tahap penimbangan.",
    meta: [
      { label: "Standar", value: "Quality Control" },
      { label: "Acuan", value: "Kode komoditas" },
    ],
    points: [
      "Petugas memeriksa kondisi kebersihan dan kadar air pada setiap kategori sampah.",
      "Material yang masih basah atau kotor dibersihkan terlebih dahulu, sementara residu tidak bernilai dipisahkan.",
      "Pengelompokan material ke dalam wadah timbang sesuai kode harga komoditas.",
    ],
  },
  {
    id: 4,
    code: "04",
    icon: Scale,
    title: "Penimbangan Digital",
    summary:
      "Penimbangan dilakukan secara terbuka di hadapan nasabah menggunakan timbangan terkalibrasi.",
    meta: [
      { label: "Satuan Padat", value: "Kilogram (kg)" },
      { label: "Satuan Cair", value: "Liter (L)" },
    ],
    points: [
      "Penimbangan dilakukan per kategori secara transparan langsung di depan nasabah.",
      "Petugas menyebutkan jenis komoditas serta angka berat bersih yang tertera pada layar timbangan.",
      "Menggunakan satuan Kilogram (kg) untuk material padat dan Liter (L) khusus minyak jelantah.",
      "Pencatatan berat akurat hingga dua angka di belakang koma.",
    ],
  },
  {
    id: 5,
    code: "05",
    icon: PenTool,
    title: "Pencatatan Transaksi",
    summary:
      "Konversi nilai rupiah otomatis dan pembaruan saldo langsung ke buku tabungan digital nasabah.",
    meta: [
      { label: "Sinkronisasi", value: "Real-time" },
      { label: "Formula", value: "Berat × Harga/kg" },
    ],
    points: [
      "Sistem menghitung nominal rupiah otomatis berdasarkan berat bersih dikalikan harga beli komoditas.",
      "Rincian tanggal, jenis komoditas, berat, harga satuan, dan total nilai tercatat dalam buku besar digital.",
      "Saldo tabungan langsung bertambah dan mutasi transaksi dapat dipantau sewaktu-waktu dari dashboard nasabah.",
    ],
  },
];

export default function ProsedurDetail() {
  const [activeTab, setActiveTab] = useState(1);
  const currentStep = SOP_STEPS.find((s) => s.id === activeTab) || SOP_STEPS[0];
  const CurrentIcon = currentStep.icon;

  return (
    <section
      id="prosedur-detail"
      className="py-20 sm:py-24 bg-white text-slate-900 border-b border-slate-200/80"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Clean Section Header */}
        <div className="max-w-2xl mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-3">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Standar Operasional Prosedur
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Rincian tahapan penyetoran & validasi
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-500 leading-relaxed">
            Lima tahapan terstandar untuk memastikan akurasi timbangan, transparansi harga, dan pencatatan saldo digital.
          </p>
        </div>

        {/* Minimalist Underline Step Navigation */}
        <div className="border-b border-slate-200 overflow-x-auto no-scrollbar">
          <nav
            aria-label="Tahapan SOP"
            className="flex items-center gap-6 sm:gap-8 min-w-max"
          >
            {SOP_STEPS.map((step) => {
              const isActive = step.id === activeTab;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveTab(step.id)}
                  className={`group relative pb-3.5 text-left transition-colors flex items-center gap-2.5 ${
                    isActive
                      ? "text-slate-900"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <span
                    className={`text-xs font-semibold tabular-nums transition-colors ${
                      isActive
                        ? "text-emerald-600"
                        : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  >
                    {step.code}
                  </span>
                  <span className="text-sm font-semibold whitespace-nowrap">
                    {step.title}
                  </span>

                  {/* Active Bottom Indicator Line */}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-600 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Single Clean Content Area (No Nested Boxes) */}
        <div className="pt-8 sm:pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Step Summary & Clean Metadata */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3 text-xs font-semibold text-emerald-600 tabular-nums mb-2">
              <CurrentIcon className="w-4 h-4" strokeWidth={1.8} />
              <span>TAHAP {currentStep.code} DARI 05</span>
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {currentStep.title}
            </h3>

            <p className="mt-3 text-sm text-slate-500 leading-relaxed">
              {currentStep.summary}
            </p>

            {/* Clean Inline Key-Value Specs */}
            <dl className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4">
              {currentStep.meta.map((item, idx) => (
                <div key={idx}>
                  <dt className="text-xs text-slate-400">{item.label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Column: Clean Divided List (No Card-inside-Card) */}
          <div className="lg:col-span-7 lg:border-l lg:border-slate-100 lg:pl-10">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Poin Pelaksanaan
            </div>

            <ul className="divide-y divide-slate-100">
              {currentStep.points.map((point, idx) => (
                <li
                  key={idx}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5"
                >
                  <span className="text-xs font-semibold text-emerald-600 tabular-nums mt-0.5 select-none">
                    0{idx + 1}
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {point}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}