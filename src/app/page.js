"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import CaraKerja from "@/components/CaraKerja";
import ProsedurDetail from "@/components/ProsedurDetail";
import KontakBankSampah from "@/components/KontakBankSampah";
import {
  Instagram,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  Menu,
  X,
  ShieldCheck,
  BarChart3,
  Leaf,
} from "lucide-react";

export default function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navLinks = [
    { id: "cara-kerja", label: "Cara Kerja" },
    { id: "prosedur-detail", label: "SOP Penyetoran" },
    { id: "kontak-bank-sampah", label: "Jaringan Unit" },
    { id: "manfaat", label: "Manfaat" },
  ];

  const handleSmoothScroll = (e, targetId) => {
    e.preventDefault();
    setIsMenuOpen(false);

    if (targetId === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const element = document.getElementById(targetId);
    if (element) {
      const navbarOffset = 64;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - navbarOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-700 antialiased selection:bg-emerald-500/20 selection:text-emerald-900">
      {/* ===== NAVBAR SAAS ===== */}
      <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo Yayasan Anambas Diperbesar Tanpa Teks Samping */}
          <a
            href="#top"
            onClick={(e) => handleSmoothScroll(e, "top")}
            aria-label="Kembali ke atas"
            className="flex items-center flex-shrink-0 focus:outline-none"
          >
            <Image
              src="/logos/yayasananambas.webp"
              alt="Yayasan Anambas"
              width={160}
              height={52}
              className="h-11 sm:h-12 w-auto object-contain"
              priority
            />
          </a>

          {/* Desktop Navigation (Smooth Scroll) */}
          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleSmoothScroll(e, item.id)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors shadow-2xs"
            >
              <span>Masuk Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200/80 px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1">
              {navLinks.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleSmoothScroll(e, item.id)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100">
              <Link
                href="/auth/login"
                onClick={() => setIsMenuOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                <span>Masuk Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ===== HERO SECTION (BERSIH, NATURAL & TERBACA JELAS) ===== */}
      <section className="relative overflow-hidden border-b border-slate-200/80">
        {/* Background Photo Natural */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('/anambas-bg4.jpg')` }}
        />

        {/* Scrim Gradien Seimbang: Foto tetap cerah & teks kiri tetap kontras */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/65 via-slate-900/35 to-transparent" />
        <div className="absolute inset-0 bg-slate-900/15" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/15 backdrop-blur-xs border border-white/25 text-xs font-medium text-white mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Kabupaten Kepulauan Anambas
            </span>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-white leading-[1.14] drop-shadow-sm">
              Sistem Manajemen & Tabungan{" "}
              <span className="text-emerald-300">Bank Sampah Anambas</span>
            </h1>

            <p className="mt-5 text-sm sm:text-base lg:text-lg text-white/95 max-w-xl leading-relaxed drop-shadow-xs">
              Pantau setoran sampah terpilah, konversi saldo rupiah secara real-time, dan kelola operasional unit Bank Sampah di seluruh Kepulauan Anambas dalam satu platform digital.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors shadow-sm"
              >
                <span>Mulai Menabung Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="https://anambasfoundation.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-white/40 bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-sm font-medium transition-colors"
              >
                <span>Kenali Yayasan Kami</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {/* Clean Inline Highlights (Tanpa Kotak-Kotak Div Berat) */}
            <div className="mt-10 pt-6 border-t border-white/25 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs sm:text-[13px] font-medium text-white drop-shadow-xs">
              <span className="inline-flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-300" />
                Pencatatan Saldo Real-Time
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                Transparansi Harga Komoditas
              </span>
              <span className="inline-flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-300" />
                Dampak Lingkungan Terukur
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== INISIATOR BAR ===== */}
      <section className="border-b border-slate-200/80 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 text-center sm:text-left">
            Program Pengelolaan Sampah Berkelanjutan oleh Yayasan Anambas
          </p>
          <Image
            src="/logos/yayasananambas.webp"
            alt="Yayasan Anambas"
            width={150}
            height={48}
            className="h-11 w-auto object-contain"
          />
        </div>
      </section>

      {/* ===== CARA KERJA ===== */}
      <CaraKerja />

      {/* ===== PROSEDUR DETAIL ===== */}
      <ProsedurDetail />

      {/* ===== KONTAK BANK SAMPAH ===== */}
      <KontakBankSampah />

      {/* ===== MANFAAT ===== */}
      <section id="manfaat" className="py-20 sm:py-24 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="relative w-full h-72 sm:h-96 rounded-xl border border-slate-200/80 overflow-hidden shadow-2xs">
              <Image
                src="/anambas-bg1.webp"
                alt="Ekosistem Lingkungan Kepulauan Anambas"
                fill
                className="object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 mb-3">
                Nilai Tambah Program
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                Manfaat Ekonomi dan Kelestarian Pesisir
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Setiap transaksi penyetoran sampah memberikan nilai ekonomi langsung bagi masyarakat sekaligus mencegah kebocoran sampah ke laut Anambas.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center flex-shrink-0 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Tabungan Ekonomi Terukur
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Saldo hasil penimbangan tercatat digital, transparan, dan dapat dicairkan kapan saja sesuai kebutuhan nasabah.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200/80 flex items-center justify-center flex-shrink-0 text-sky-600">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Perlindungan Ekosistem Laut
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Memastikan sampah plastik, kertas, dan logam terkelola di unit daur ulang sehingga tidak mencemari perairan Kepulauan Anambas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FOOTER LIGHT SAAS ===== */}
      <footer className="bg-slate-50 text-slate-600 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Image
              src="/logos/yayasananambas.webp"
              alt="Yayasan Anambas"
              width={140}
              height={46}
              className="h-10 w-auto object-contain"
            />
            <p className="text-xs text-slate-500 leading-relaxed">
              Platform digital pengelolaan bank sampah dan tabungan daur ulang untuk Kabupaten Kepulauan Anambas.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3.5">
              Navigasi
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              {navLinks.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => handleSmoothScroll(e, item.id)}
                    className="hover:text-emerald-600 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/auth/login" className="hover:text-emerald-600 transition-colors">
                  Masuk Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3.5">
              Sekretariat & Kontak
            </h4>
            <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <p>Ruko Taman Duta Mas Blok T No. 10, Batam Centre, Batam 29163</p>
              <p>
                Email:{" "}
                <a
                  href="mailto:connect@anambasfoundation.org"
                  className="text-slate-900 font-medium hover:text-emerald-600 transition-colors"
                >
                  connect@anambasfoundation.org
                </a>
              </p>
              <p className="tabular-nums">
                Telepon:{" "}
                <a
                  href="tel:+628117047627"
                  className="text-slate-900 font-medium hover:text-emerald-600 transition-colors"
                >
                  +62 811-7047-627
                </a>
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3.5">
              Kanal Resmi
            </h4>
            <a
              href="https://www.instagram.com/anambasorg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors shadow-2xs"
            >
              <Instagram className="w-4 h-4 text-emerald-600" />
              <span>@anambasorg</span>
            </a>
          </div>
        </div>

        <div className="border-t border-slate-200/80 bg-white py-5 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>© 2026 Yayasan Anambas. All rights reserved.</span>
            <span>Sistem Manajemen Bank Sampah Anambas</span>
          </div>
        </div>
      </footer>
    </div>
  );
}