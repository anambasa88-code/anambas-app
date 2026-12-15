import { Users, Waves } from "lucide-react";
import type { SetoranTipeSectionProps } from "@/types/nasabah-dashboard";

export default function SetoranTipeSection({
  communityKg = 0,
  oceanDebrisKg = 0,
  totalKg = 0,
  formatKg,
}: SetoranTipeSectionProps) {
  const communityPct = totalKg > 0 ? (communityKg / totalKg) * 100 : 0;
  const oceanDebrisPct = totalKg > 0 ? (oceanDebrisKg / totalKg) * 100 : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Community */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Users className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                Setoran Community
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sampah terpilah dari rumah tangga dan komunitas
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
            {communityPct.toFixed(1)}%
          </span>
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <p className="text-lg md:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatKg(communityKg)}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            dari {formatKg(totalKg)} total berat
          </span>
        </div>

        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, communityPct))}%` }}
          />
        </div>
      </div>

      {/* Ocean Debris */}
      <div className="p-4 md:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/40 flex items-center justify-center text-sky-600 dark:text-sky-400">
              <Waves className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                Setoran Ocean Debris
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sampah pesisir dan perairan laut
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md border border-sky-200/80 dark:border-sky-800/70 bg-sky-50/60 dark:bg-sky-950/30 text-[11px] font-medium text-sky-700 dark:text-sky-300 tabular-nums">
            {oceanDebrisPct.toFixed(1)}%
          </span>
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <p className="text-lg md:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatKg(oceanDebrisKg)}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            dari {formatKg(totalKg)} total berat
          </span>
        </div>

        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-sky-500 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, oceanDebrisPct))}%` }}
          />
        </div>
      </div>
    </div>
  );
}
