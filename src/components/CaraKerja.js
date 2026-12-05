"use client";

import Link from "next/link";
import { Recycle, Scale, Wallet, ArrowRight } from "lucide-react";

const STEPS = [
  {
    id: 1,
    number: "1",
    icon: Recycle,
    title: "Pilah Sampah",
    description:
      "Pisahkan kertas, plastik, dan logam dalam kondisi bersih serta kering dari rumah sebelum dibawa ke unit.",
    desktopPos: "lg:left-[108px] lg:top-[240px]",
  },
  {
    id: 2,
    number: "2",
    icon: Scale,
    title: "Setor & Timbang",
    description:
      "Bawa sampah terpilah ke unit terdekat untuk verifikasi kualitas dan penimbangan digital secara transparan.",
    desktopPos: "lg:left-[520px] lg:top-[148px]",
  },
  {
    id: 3,
    number: "3",
    icon: Wallet,
    title: "Dapatkan Saldo",
    description:
      "Berat sampah langsung terkonversi otomatis menjadi saldo rupiah di rekening digital dan siap dicairkan.",
    desktopPos: "lg:left-[920px] lg:top-[16px]",
  },
];

export default function CaraKerja() {
  return (
    <section
      id="cara-kerja"
      className="relative overflow-hidden bg-white py-20 sm:py-28 text-slate-900 border-b border-slate-200/80"
    >
      {/* Ambient Soft Circle Accent (Right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 h-[440px] w-[440px] rounded-full bg-slate-100/70 blur-2xl"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top-Left Editorial Header + CTA */}
        <div className="max-w-md">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-3">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Alur Menabung Sampah
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15]">
            Tiga langkah mudah ubah sampah jadi saldo
          </h2>

          <p className="mt-4 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
            Proses pencatatan terintegrasi dari pemilahan rumah tangga hingga saldo tabungan masuk secara real-time.
          </p>

          <div className="mt-6">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              Mulai Menabung
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Stepped Curve Flow Diagram */}
        <div className="relative mt-14 lg:-mt-28 lg:h-[460px]">
          {/* Desktop Curved Connecting Line (SVG) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 460"
            fill="none"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full overflow-visible z-10"
          >
            <defs>
              <filter id="curveShadow" x="-10%" y="-10%" width="120%" height="140%">
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="6"
                  floodColor="#10b981"
                  floodOpacity="0.16"
                />
              </filter>
            </defs>

            <path
              d="M 16 218 C 52 246, 92 268, 136 268 C 228 268, 290 176, 415 176 L 548 176 C 675 176, 765 44, 948 44 C 985 44, 1015 47, 1038 52"
              stroke="#10b981"
              strokeWidth="3.5"
              strokeLinecap="round"
              filter="url(#curveShadow)"
            />
          </svg>

          {/* Mobile Vertical Connecting Line */}
          <div
            aria-hidden="true"
            className="lg:hidden absolute left-7 top-6 bottom-12 w-0.5 bg-gradient-to-b from-emerald-500 via-emerald-400 to-emerald-200"
          />

          {/* 3 Step Nodes */}
          <div className="relative flex flex-col gap-10 lg:block lg:h-full">
            {STEPS.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.id}
                  className={`relative flex lg:block items-start gap-5 lg:absolute lg:w-[270px] ${step.desktopPos}`}
                >
                  {/* Clean Floating Node Card — Langsung ikon tanpa kotak dalam */}
                  <div className="relative z-20 w-14 h-14 rounded-2xl bg-white border border-slate-200/80 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.12)] flex items-center justify-center flex-shrink-0">
                    <Icon className="w-6 h-6 text-slate-700" strokeWidth={1.8} />
                  </div>

                  {/* Step Text Content + Background Number Shadow Watermark */}
                  <div className="relative z-20 lg:mt-6 pt-0.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute -top-7 right-2 lg:-right-3 text-[104px] font-extrabold leading-none text-slate-100/95 tabular-nums -z-10"
                    >
                      {step.number}
                    </span>

                    <h3 className="text-[16px] sm:text-[17px] font-bold text-slate-900 tracking-tight">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-[13.5px] text-slate-500 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}