"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Dictionary } from "@/i18n";
import { CONDITIONS, type Condition, type Group, type Urgency } from "@/lib/health";

type T = Dictionary["health"];
type Lang = "en" | "hi";

const GROUPS: Group[] = ["calving", "udder", "feeding", "infectious", "ticks", "calves", "other"];
const URGENCY_STYLE: Record<Urgency, string> = {
  now: "bg-[#fde2d4] text-[#9a3412]",
  today: "bg-soil-soft text-soil",
  plan: "bg-forest-soft text-forest-dark",
};

/** Lower-case, and treat Hindi nukta letters the same as plain ones, so "बुखार" finds "बुख़ार". */
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/़/g, "");

const haystack = (c: Condition) =>
  norm([c.name.en, c.name.hi, c.about.en, c.about.hi, ...c.signs.en, ...c.signs.hi].join(" "));

export function HealthSearch({ lang, t }: { lang: Lang; t: T }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<Group | "all">("all");
  const [open, setOpen] = useState<Set<string>>(new Set());

  const index = useMemo(() => CONDITIONS.map((c) => [c, haystack(c)] as const), []);
  const words = norm(query).split(/\s+/).filter(Boolean);
  const shown = index
    .filter(([c, text]) => (group === "all" || c.group === group) && words.every((w) => text.includes(w)))
    .map(([c]) => c);

  const toggle = (id: string, isOpen: boolean) =>
    setOpen((prev) => {
      if (prev.has(id) === isOpen) return prev;
      const next = new Set(prev);
      if (isOpen) next.add(id);
      else next.delete(id);
      return next;
    });

  /** From the emergency list: clear filters, open the card and scroll to it. */
  const jumpTo = (id: string) => {
    setQuery("");
    setGroup("all");
    toggle(id, true);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const urgent = CONDITIONS.filter((c) => c.urgency === "now");

  return (
    <>
      <section className="flex flex-col gap-3 rounded-card border-2 border-[#f4b9a0] bg-[#fff4ee] p-5 md:p-6" aria-labelledby="call-now">
        <h2 id="call-now" className="text-lg font-extrabold text-[#9a3412]">{t.callNowTitle}</h2>
        <ul className="flex flex-wrap gap-2">
          {urgent.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => jumpTo(c.id)}
                className="min-h-11 rounded-full border-2 border-[#f4b9a0] bg-surface px-4 text-left text-[15px] font-bold text-ink hover:border-[#9a3412]">
                {c.name[lang]}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="problems">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="problems" className="text-2xl font-extrabold">{t.conditionsTitle}</h2>
          <span className="text-[14px] text-muted" aria-live="polite">{shown.length === 1 ? t.countOne : t.count.replace("{n}", String(shown.length))}</span>
        </div>
        <label className="flex flex-col gap-1">
          <span className="sr-only">{t.searchLabel}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder}
            className="min-h-13 rounded-control border-2 border-line bg-surface px-4 text-base outline-none focus:border-forest" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.conditionsTitle}>
          {(["all", ...GROUPS] as const).map((g) => {
            const on = group === g;
            return (
              <button key={g} type="button" aria-pressed={on} onClick={() => setGroup(g)}
                className={`min-h-11 rounded-full border-2 px-4 text-[15px] font-bold ${on ? "border-forest bg-forest-soft text-forest-dark" : "border-line bg-surface text-ink"}`}>
                {g === "all" ? t.all : t[`group_${g}`]}
              </button>
            );
          })}
        </div>

        {shown.length === 0 ? (
          <p className="rounded-card bg-surface p-5 text-muted">{t.noResults}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((c) => (
              <li key={c.id} id={c.id} className="scroll-mt-24">
                <details open={open.has(c.id)} onToggle={(e) => toggle(c.id, e.currentTarget.open)}
                  className="group rounded-card bg-surface shadow-[0_2px_10px_rgba(30,42,30,0.06)]">
                  <summary className="flex cursor-pointer list-none flex-col gap-1.5 p-4 md:p-5 [&::-webkit-details-marker]:hidden">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-0.5 text-[13px] font-bold ${URGENCY_STYLE[c.urgency]}`}>{t[`urgency_${c.urgency}`]}</span>
                      <span className="text-[13px] font-semibold text-muted">{t[`group_${c.group}`]}</span>
                      {c.zoonotic && <span className="rounded-full bg-[#e3ecf5] px-3 py-0.5 text-[13px] font-bold text-[#1e4e79]">{t.zoonotic}</span>}
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-extrabold leading-snug">{c.name[lang]}</h3>
                      <span aria-hidden="true" className="mt-1 text-xl leading-none text-muted transition group-open:rotate-45">+</span>
                    </div>
                    <p className="text-[15px] text-muted">{c.about[lang]}</p>
                  </summary>
                  <div className="grid gap-4 border-t border-line p-4 md:grid-cols-3 md:p-5">
                    {([["signs", c.signs], ["act", c.act], ["prevent", c.prevent]] as const).map(([key, list]) =>
                      list[lang].length ? (
                        <div key={key} className="flex flex-col gap-2">
                          <h4 className={`text-[15px] font-extrabold ${key === "act" ? "text-[#9a3412]" : ""}`}>{t[key]}</h4>
                          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-snug">
                            {list[lang].map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </div>
                      ) : null,
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted md:col-span-3">
                      <span>{t.page.replace("{page}", c.page)}</span>
                      {c.group === "infectious" && (
                        <Link href={`/${lang}/reminders`} className="font-bold text-forest">{t.vaccineReminders}</Link>
                      )}
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
