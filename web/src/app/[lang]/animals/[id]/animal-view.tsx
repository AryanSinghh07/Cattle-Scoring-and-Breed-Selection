"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimalForm, apiErrorText } from "@/components/animal-form";
import { ArrowLeftIcon, CameraIcon, PhotoIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import { api, ApiError, type AnalysisSummary, type Animal } from "@/lib/api";
import { farmerScore, formatDate, LABEL_TEXT, labelFor } from "@/lib/bcs";
import { breedName } from "@/lib/breeds";
import { useRequireSession } from "@/lib/session";
import { BcsChart } from "./bcs-chart";
import { AnimalReminders } from "./animal-reminders";
import { FeedPlans } from "./feed-plans";

type T = Dictionary["animals"];

export const animalTitle = (a: Animal, t: T) => a.name || (a.tag_id ? t.tag.replace("{tag}", a.tag_id) : t.unnamed);

export function AnimalView({ lang, id, t, tf, tr, ts, appName, labels }: {
  lang: string; id: string; t: T; tf: Dictionary["feed"]; tr: Dictionary["reminders"]; ts: Dictionary["schedules"]; appName: string;
  labels: Record<string, string>;
}) {
  const session = useRequireSession(lang, `/${lang}/animals/${id}`);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [history, setHistory] = useState<AnalysisSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    Promise.all([api.getAnimal(id), api.animalHistory(id)]).then(
      ([a, h]) => { setAnimal(a); setHistory(h); },
      (e) => setError(e instanceof ApiError && (e.status === 404 || e.status === 422) ? t.notFound : apiErrorText(e, t)),
    );
  }, [userId, id, t]);

  const back = (
    <Link href={`/${lang}/animals`} className="flex items-center gap-1.5 self-start text-[15px] font-bold text-forest no-underline">
      <ArrowLeftIcon size={18} /> {t.back}
    </Link>
  );

  if (error) return <div className="flex flex-col gap-4">{back}<p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{error}</p></div>;
  if (!animal || !history) return <div className="flex flex-col gap-4">{back}<p className="text-muted">{t.loading}</p></div>;

  const scored = history.filter((h) => h.bcs_score != null);
  const latest = scored[0];
  const chartPoints = scored.map((h) => {
    const s = farmerScore(h.bcs_score!);
    return { id: h.id, date: h.created_at, score: s, label: labels[labelFor(s)] ?? labelFor(s) };
  });
  const details = [t[animal.species], breedName(animal.breed_slug, lang), animal.tag_id && t.tag.replace("{tag}", animal.tag_id)].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-5">
      {back}
      {editing ? (
        <AnimalForm t={t} lang={lang} animal={animal} onCancel={() => setEditing(false)}
          onSaved={(a) => { setAnimal(a); setEditing(false); }} />
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold md:text-4xl">{animalTitle(animal, t)}</h1>
            <p className="mt-1 text-[16px] text-muted">{details}</p>
          </div>
          <div className="flex gap-2.5">
            <button type="button" onClick={() => setEditing(true)} className="min-h-12 rounded-control border-2 border-line bg-surface px-5 font-bold">{t.edit}</button>
            <Link href={`/${lang}/analyze`} className="flex min-h-12 items-center gap-2 rounded-control bg-forest px-5 font-bold text-white no-underline hover:bg-forest-dark">
              <CameraIcon size={20} /> {t.analyzeThis}
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-[1fr_2fr] md:gap-6">
        <section className="flex flex-col gap-2 rounded-card bg-surface p-5 md:p-6">
          <h2 className="text-[17px] font-bold">{t.latest}</h2>
          {latest ? (
            <>
              <div className="flex items-baseline gap-3">
                <span className="text-5xl font-extrabold tabular-nums">{farmerScore(latest.bcs_score!)}</span>
                <span className={`text-xl font-extrabold ${LABEL_TEXT[labelFor(farmerScore(latest.bcs_score!))]}`}>
                  {labels[labelFor(farmerScore(latest.bcs_score!))]}
                </span>
              </div>
              <p className="text-[15px] text-muted">{t.checked.replace("{date}", formatDate(latest.created_at, lang))}</p>
              <Link href={`/${lang}/analyses/${latest.id}`} className="mt-1 self-start font-bold text-forest">{t.open} →</Link>
            </>
          ) : (
            <p className="text-[15px] text-muted">{t.noResults}</p>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
          <h2 className="text-[17px] font-bold">{t.chartTitle}</h2>
          {chartPoints.length > 0 && <BcsChart points={chartPoints} lang={lang} t={t} />}
          {chartPoints.length < 2 && <p className="text-[15px] text-muted">{t.chartNeedTwo}</p>}
        </section>
      </div>

      <section className="flex flex-col rounded-card bg-surface p-5 md:p-6">
        <h2 className="mb-2 text-[17px] font-bold">{t.history}</h2>
        {history.length === 0 ? (
          <p className="text-[15px] text-muted">{t.noHistory}</p>
        ) : (
          <ul className="flex flex-col">
            {history.map((h) => {
              const s = h.bcs_score != null ? farmerScore(h.bcs_score) : null;
              const breed = h.breed_unsure ? t.breedUnsure : breedName(h.breed_slug, lang);
              return (
                <li key={h.id} className="border-b border-[#efe8da] last:border-0">
                  <Link href={`/${lang}/analyses/${h.id}`} className="flex min-h-14 items-center gap-4 py-2 text-ink no-underline hover:bg-ground/60">
                    <span className="w-28 shrink-0 text-[15px] text-muted">{formatDate(h.created_at, lang)}</span>
                    <span className="w-10 text-lg font-extrabold tabular-nums">{s ?? "–"}</span>
                    <span className={`flex-1 font-bold ${s != null ? LABEL_TEXT[labelFor(s)] : ""}`}>
                      {s != null ? labels[labelFor(s)] : ""}
                      {breed && <span className="ml-2 font-normal text-muted">· {breed}</span>}
                    </span>
                    {h.photo_consent && <span title={t.withPhotos} className="text-muted"><PhotoIcon size={18} /><span className="sr-only">{t.withPhotos}</span></span>}
                    <span aria-hidden="true" className="text-muted">›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AnimalReminders lang={lang} t={tr} ta={t} ts={ts} animal={animal} appName={appName} />

      <FeedPlans lang={lang} t={tf} animalId={animal.id} />
    </div>
  );
}
