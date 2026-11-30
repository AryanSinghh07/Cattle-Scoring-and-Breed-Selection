"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiErrorText } from "@/components/animal-form";
import { ArrowLeftIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import { api, ApiError, type AnalysisDetail, type Animal, type View } from "@/lib/api";
import { farmerScore, formatDate, LABEL_TEXT, labelFor } from "@/lib/bcs";
import { breedName } from "@/lib/breeds";
import { useRequireSession } from "@/lib/session";
import { animalTitle } from "../../animals/[id]/animal-view";

type T = Dictionary["animals"];
type TA = Dictionary["analyze"];

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#efe8da] py-2 text-[15px] last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right font-bold">{value}</span>
    </div>
  );
}

export function SavedAnalysis({ lang, id, t, ta, reportText }: { lang: string; id: string; t: T; ta: TA; reportText: string }) {
  const session = useRequireSession(lang, `/${lang}/analyses/${id}`);
  const [row, setRow] = useState<AnalysisDetail | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [error, setError] = useState<string | null>(null);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    api.getAnalysis(id).then(
      (r) => {
        setRow(r);
        if (r.animal_id) api.getAnimal(r.animal_id).then(setAnimal, () => undefined);
      },
      (e) => setError(e instanceof ApiError && (e.status === 404 || e.status === 422) ? t.notFoundResult : apiErrorText(e, t)),
    );
  }, [userId, id, t, ta]);

  const back = row?.animal_id ? `/${lang}/animals/${row.animal_id}` : `/${lang}/animals`;
  const backLink = (
    <Link href={back} className="flex items-center gap-1.5 self-start text-[15px] font-bold text-forest no-underline">
      <ArrowLeftIcon size={18} /> {animal ? animalTitle(animal, t) : t.back}
    </Link>
  );

  if (error) return <div className="flex flex-col gap-4">{backLink}<p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{error}</p></div>;
  if (!row) return <div className="flex flex-col gap-4">{backLink}<p className="text-muted">{t.loading}</p></div>;

  const labels = ta.labels as Record<string, string>;
  const s = row.bcs?.farmer_score ?? (row.bcs_score != null ? farmerScore(row.bcs_score) : null);
  const m = row.measurements;
  const cm = (v: number | null | undefined) => (v == null ? ta.needsMarker : `${v.toFixed(0)} cm`);
  const breed = row.breed_unsure ? t.breedUnsure : breedName(row.breed_slug, lang);
  const photos = (["side", "top", "back"] as View[]).filter((v) => row.photo_urls?.[v]);
  const viewName: Record<View, string> = { side: ta.side, top: ta.top, back: ta.back };

  return (
    <div className="flex flex-col gap-5">
      {backLink}
      <div>
        <p className="text-[15px] font-semibold text-muted">{t.savedResult}</p>
        <h1 className="text-2xl font-extrabold md:text-4xl">{formatDate(row.created_at, lang)}</h1>
      </div>

      <div className="grid gap-5 md:grid-cols-2 md:gap-6">
        <section className="flex flex-col gap-2 rounded-card bg-surface p-5 md:p-6">
          <h2 className="text-[17px] font-bold">{ta.bodyCondition}</h2>
          {s != null ? (
            <div className="flex items-baseline gap-3">
              <span className="text-5xl font-extrabold tabular-nums">{s}</span>
              <span className={`text-xl font-extrabold ${LABEL_TEXT[labelFor(s)]}`}>{labels[labelFor(s)]}</span>
            </div>
          ) : <p className="text-muted">–</p>}
          {row.bcs && <p className="text-[15px] leading-relaxed">{(ta.advice as Record<string, string>)[labelFor(s ?? 3)]}</p>}
          <div className="mt-2">
            <Row label={ta.breed} value={breed ?? "–"} />
            <Row label={t.animal} value={animal ? animalTitle(animal, t) : t.noAnimal} />
          </div>
        </section>

        <section className="flex flex-col gap-1 rounded-card bg-surface p-5 md:p-6">
          <h2 className="mb-1 text-[17px] font-bold">{t.measurements}</h2>
          <Row label={ta.bodyLength} value={cm(m?.body_length_cm)} />
          <Row label={ta.bodyDepth} value={cm(m?.body_depth_cm)} />
          {m?.leg_length_cm != null && <Row label={ta.legLength} value={cm(m.leg_length_cm)} />}
          {m?.rump_width_cm != null && <Row label={ta.rumpWidth} value={cm(m.rump_width_cm)} />}
          {m?.hip_width_cm != null && <Row label={ta.hipWidth} value={cm(m.hip_width_cm)} />}
          {m?.depth_ratio != null && <Row label={ta.depthRatio} value={m.depth_ratio} />}
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
        <h2 className="text-[17px] font-bold">{t.photos}</h2>
        {photos.length === 0 ? (
          <p className="text-[15px] text-muted">{t.photosNone}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((v) => (
              <figure key={v} className="flex flex-col gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from storage */}
                <img src={row.photo_urls[v]} alt={viewName[v]} className="w-full rounded-2xl bg-[#ddd3bf] object-cover" />
                <figcaption className="text-[14px] text-muted">{viewName[v]}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      <Link href={`/${lang}/help/new?category=wrong_score&analysis=${id}`}
        className="flex min-h-12 items-center justify-center self-start rounded-control border-2 border-line bg-surface px-5 font-bold text-ink no-underline hover:border-forest">
        {reportText}
      </Link>
    </div>
  );
}
