"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { api, type FeedInfo } from "@/lib/api";
import { formatDate } from "@/lib/bcs";
import { listPlans, type SavedPlan } from "@/lib/feed-store";
import { PlanResult, rupees } from "../../feed/plan-result";

type T = Dictionary["feed"];

/** Saved feeding plans of one animal, newest first; a plan opens in place. */
export function FeedPlans({ lang, t, animalId }: { lang: string; t: T; animalId: string }) {
  const [plans, setPlans] = useState<SavedPlan[] | null>(null);
  const [feeds, setFeeds] = useState<Record<string, FeedInfo>>({});
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    listPlans(animalId).then(setPlans, () => setPlans([]));
    api.rationFeeds().then((r) => setFeeds(Object.fromEntries(r.feeds.map((f) => [f.id, f]))), () => undefined);
  }, [animalId]);

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">{t.plansTitle}</h2>
        <Link href={`/${lang}/feed?animal=${animalId}`} className="font-bold text-forest">{t.newPlan} →</Link>
      </div>
      {plans === null ? null : plans.length === 0 ? (
        <p className="text-[15px] text-muted">{t.noPlans}</p>
      ) : (
        <ul className="flex flex-col">
          {plans.map((p) => {
            const isOpen = open === p.id;
            return (
              <li key={p.id} className="border-b border-[#efe8da] last:border-0">
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}
                  className="flex min-h-14 w-full items-center gap-4 py-2 text-left">
                  <span className="w-28 shrink-0 text-[15px] text-muted">{formatDate(p.created_at, lang)}</span>
                  <span className="flex-1 font-bold tabular-nums">{p.cost_per_day != null ? `${rupees(Number(p.cost_per_day), lang)} ${t.perDay}` : "–"}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${p.status === "balanced" ? "bg-forest-soft text-forest-dark" : "bg-thin-soft text-thin"}`}>
                    {p.status === "balanced" ? "✓" : "!"}
                  </span>
                  <span aria-hidden="true" className="text-muted">{isOpen ? "▾" : "›"}</span>
                </button>
                {isOpen && <div className="pb-4"><PlanResult lang={lang} t={t} result={p.result} feeds={feeds} compact /></div>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
