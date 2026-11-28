"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimalForm, apiErrorText } from "@/components/animal-form";
import { CameraIcon, CowIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import { api, type AnalysisSummary, type Animal } from "@/lib/api";
import { farmerScore, formatDate, LABEL_TEXT, labelFor } from "@/lib/bcs";
import { breedName } from "@/lib/breeds";
import { useRequireSession } from "@/lib/session";
import { animalTitle } from "./[id]/animal-view";

type T = Dictionary["animals"];

export function AnimalsList({ lang, t, labels }: { lang: string; t: T; labels: Record<string, string> }) {
  const session = useRequireSession(lang, `/${lang}/animals`);
  const [animals, setAnimals] = useState<Animal[] | null>(null);
  const [latest, setLatest] = useState<Map<string, AnalysisSummary>>(new Map());
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    Promise.all([api.listAnimals(), api.listAnalyses()]).then(
      ([list, recent]) => {
        // Newest first, so the first one seen per animal is its latest result.
        const map = new Map<string, AnalysisSummary>();
        for (const r of recent) if (r.animal_id && r.bcs_score != null && !map.has(r.animal_id)) map.set(r.animal_id, r);
        setAnimals(list);
        setLatest(map);
      },
      (e) => { setAnimals([]); setError(apiErrorText(e, t)); },
    );
  }, [userId, t]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-4xl">{t.title}</h1>
          <p className="mt-1 text-[16px] text-muted">{t.intro}</p>
        </div>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} disabled={!animals}
            className="min-h-12 rounded-control bg-forest px-5 font-bold text-white hover:bg-forest-dark disabled:opacity-60">
            + {t.add}
          </button>
        )}
      </div>

      {adding && (
        <div className="md:max-w-3xl">
          <AnimalForm t={t} lang={lang} onCancel={() => setAdding(false)}
            onSaved={(a) => { setAnimals((list) => [a, ...(list ?? [])]); setAdding(false); }} />
        </div>
      )}

      {error && <p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{error}</p>}
      {!animals ? (
        <p className="text-muted">{t.loading}</p>
      ) : animals.length === 0 && !error ? (
        <section className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center">
          <CowIcon size={40} className="text-forest" />
          <p className="max-w-md text-[16px] text-muted">{t.empty}</p>
          <Link href={`/${lang}/analyze`} className="flex min-h-12 items-center gap-2 rounded-control bg-forest px-5 font-bold text-white no-underline hover:bg-forest-dark">
            <CameraIcon size={20} /> {t.analyzeCta}
          </Link>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {animals.map((a) => {
            const r = latest.get(a.id);
            const s = r ? farmerScore(r.bcs_score!) : null;
            return (
              <li key={a.id}>
                <Link href={`/${lang}/animals/${a.id}`}
                  className="flex h-full flex-col gap-3 rounded-card border-2 border-transparent bg-surface p-5 text-ink no-underline transition hover:border-forest-soft hover:shadow-[0_8px_24px_rgba(30,42,30,0.08)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-extrabold">{animalTitle(a, t)}</h2>
                      <p className="text-[14px] text-muted">{[t[a.species], breedName(a.breed_slug, lang)].filter(Boolean).join(" · ")}</p>
                    </div>
                    <span className="rounded-full bg-forest-soft p-2 text-forest"><CowIcon size={22} /></span>
                  </div>
                  {s != null ? (
                    <div className="mt-auto flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tabular-nums">{s}</span>
                      <span className={`font-bold ${LABEL_TEXT[labelFor(s)]}`}>{labels[labelFor(s)]}</span>
                      <span className="ml-auto text-[13px] text-muted">{formatDate(r!.created_at, lang)}</span>
                    </div>
                  ) : (
                    <p className="mt-auto text-[14px] text-muted">{t.noResults}</p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
