"use client";

import type { Dictionary } from "@/i18n";
import type { FeedInfo, RationPlan } from "@/lib/api";

type T = Dictionary["feed"];

export const SOURCES_URL = "https://github.com/AryanSinghh07/Cattle-Scoring-and-Breed-Selection/blob/main/docs/feed-sources.md";

export const rupees = (v: number, lang: string) =>
  new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);

const num = (v: number, lang: string, digits = 1) =>
  new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { maximumFractionDigits: digits }).format(v);

export function feedName(id: string, feeds: Record<string, FeedInfo>, lang: string) {
  const f = feeds[id];
  return f ? (lang === "hi" ? f.hi : f.en) : id;
}

/** One nutrient: what is needed and what the plan gives, with a bar (100% = need). */
function Check({ label, need, got, unit, lang, digits = 1 }: {
  label: string; need: number; got: number; unit: string; lang: string; digits?: number;
}) {
  const pct = need > 0 ? (got / need) * 100 : 100;
  const ok = pct >= 99;
  return (
    <div className="grid grid-cols-[7rem_1fr] items-center gap-x-3 gap-y-1 py-2 sm:grid-cols-[9rem_1fr_9rem]">
      <span className="text-[15px] font-semibold">{label}</span>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-[#ece4d4]" aria-hidden="true">
        <span className={`absolute inset-y-0 left-0 rounded-full ${ok ? "bg-forest" : "bg-check-dot"}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className={`col-span-2 text-[14px] tabular-nums sm:col-span-1 sm:text-right ${ok ? "text-muted" : "font-bold text-thin"}`}>
        {num(got, lang, digits)} / {num(need, lang, digits)} {unit}
      </span>
    </div>
  );
}

export function PlanResult({ lang, t, result, feeds, compact = false }: {
  lang: string; t: T; result: RationPlan; feeds: Record<string, FeedInfo>; compact?: boolean;
}) {
  const { needs, plan } = result;
  const g = plan.supplied;
  const balanced = plan.status === "balanced";
  const mineral = plan.mineral_needed.ca_g > 0 || plan.mineral_needed.p_g > 0;

  return (
    <div className="flex flex-col gap-4">
      <p className={`rounded-2xl p-4 text-[16px] font-semibold ${balanced ? "bg-forest-soft text-forest-dark" : "bg-thin-soft text-thin"}`} role="status">
        {balanced ? "✓ " : "! "}{balanced ? t.balanced : t.short}
      </p>

      <div className={`grid gap-4 ${compact ? "" : "lg:grid-cols-[1.2fr_1fr]"}`}>
        <section className="flex flex-col rounded-card bg-surface p-5">
          <h3 className="mb-2 text-[17px] font-bold">{t.resultTitle}</h3>
          <ul className="flex flex-col">
            {plan.items.map((it) => (
              <li key={it.id} className="flex items-baseline justify-between gap-3 border-b border-[#efe8da] py-2.5 last:border-0">
                <span className="text-[16px] font-semibold">{feedName(it.id, feeds, lang)}</span>
                <span className="flex items-baseline gap-3 tabular-nums">
                  <span className="text-xl font-extrabold">{num(it.kg_as_fed, lang)}</span>
                  <span className="text-[14px] text-muted">{t.kgDay}</span>
                  <span className="w-16 text-right text-[14px] text-muted">{rupees(it.cost, lang)}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-baseline justify-between border-t-2 border-line pt-3">
            <span className="text-[16px] font-bold">{t.total}</span>
            <span className="text-2xl font-extrabold tabular-nums">{rupees(g.cost, lang)} <span className="text-[14px] font-semibold text-muted">{t.perDay}</span></span>
          </div>
        </section>

        <section className="flex flex-col rounded-card bg-surface p-5">
          <h3 className="mb-1 text-[17px] font-bold">{t.checkTitle}</h3>
          <Check label={t.energy} need={needs.me_mcal} got={g.me_mcal} unit="Mcal" lang={lang} />
          <Check label={t.protein} need={needs.cp_g} got={g.cp_g} unit="g" lang={lang} digits={0} />
          <Check label={t.calcium} need={needs.ca_g} got={g.ca_g} unit="g" lang={lang} />
          <Check label={t.phosphorus} need={needs.p_g} got={g.p_g} unit="g" lang={lang} />
          <div className="mt-2 flex flex-col gap-1 border-t border-[#efe8da] pt-3 text-[14px] text-muted">
            <span>{t.dryMatter}: <b className="text-ink">{num(g.dm_kg, lang)} kg</b> {t.dmLimit.replace("{limit}", num(needs.dmi_kg, lang))}</span>
            <span>{t.roughage}: <b className="text-ink">{num(g.roughage_pct, lang, 0)}%</b> ({t.roughageGuide.replace("{pct}", num(plan.roughage_guide_pct, lang, 0))})</span>
          </div>
        </section>
      </div>

      {mineral && (
        <section className="rounded-card bg-[#fff4e5] p-5 text-[#5a2e04]">
          <h3 className="mb-1 text-[16px] font-bold">{t.mineralTitle}</h3>
          <p className="text-[15px]">{t.mineralText.replace("{ca}", num(plan.mineral_needed.ca_g, lang)).replace("{p}", num(plan.mineral_needed.p_g, lang))}</p>
          <p className="mt-1 text-[14px]">{t.mineralAlways}</p>
        </section>
      )}

      {result.current && (
        <section className="flex flex-col gap-2 rounded-card bg-surface p-5">
          <h3 className="text-[17px] font-bold">{t.compareTitle}</h3>
          <div className="flex flex-wrap gap-x-8 gap-y-1 text-[15px]">
            <span>{t.nowCosts}: <b className="tabular-nums">{rupees(result.current.supplied.cost, lang)}</b></span>
            <span>{t.planCosts}: <b className="tabular-nums">{rupees(g.cost, lang)}</b></span>
          </div>
          {result.saving_per_day != null && (
            <p className={`text-[16px] font-bold ${result.saving_per_day >= 0 ? "text-forest-dark" : "text-soil"}`}>
              {result.saving_per_day >= 0
                ? t.saving.replace("{amount}", rupees(result.saving_per_day, lang))
                : t.extra.replace("{amount}", rupees(-result.saving_per_day, lang))}
            </p>
          )}
          {(() => {
            const gp = result.current.gaps;
            const short = [
              gp.me_mcal < -0.05 && `${t.energy} ${num(-gp.me_mcal, lang)} Mcal`,
              gp.cp_g < -5 && `${t.protein} ${num(-gp.cp_g, lang, 0)} g`,
            ].filter(Boolean);
            return <p className="text-[15px] text-muted">{short.length ? `${t.nowShort} ${short.join(", ")}` : t.nowOk}</p>;
          })()}
        </section>
      )}

      {needs.notes.length > 0 && (
        <section className="rounded-card bg-surface p-5">
          <h3 className="mb-1 text-[15px] font-bold">{t.notes}</h3>
          <ul className="list-disc pl-5 text-[14px] leading-relaxed text-muted">
            {needs.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </section>
      )}

      {!compact && (
        <p className="text-[13px] leading-relaxed text-muted">
          {t.disclaimer} {t.sources}{" "}
          <a href={SOURCES_URL} target="_blank" rel="noopener" className="font-semibold text-forest">{t.sourcesLink}</a>
        </p>
      )}
    </div>
  );
}
