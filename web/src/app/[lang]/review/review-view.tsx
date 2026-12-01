"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { ApiError, api, type ReviewItem, type View } from "@/lib/api";
import { LABEL_TEXT, farmerScore, formatDate, labelFor } from "@/lib/bcs";
import { breedName, breedsFor } from "@/lib/breeds";
import { PointsPhoto } from "./points-photo";

type T = Dictionary["review"];

const VIEWS: View[] = ["side", "top", "back"];
const BCS_STEPS = Array.from({ length: 17 }, (_, i) => 1 + i * 0.25); // 1.00 … 5.00
const fmt = (n: number) => n.toFixed(2);

export function ReviewView({ lang, t, labels, itemParam }: {
  lang: string; t: T; labels: Record<string, string>; itemParam: string | null;
}) {
  const [waiting, setWaiting] = useState<number | null>(null);
  const [item, setItem] = useState<ReviewItem | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "empty" | "error">("loading");
  const [errorText, setErrorText] = useState("");
  const [bcs, setBcs] = useState("");
  const [breed, setBreed] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const skipped = useRef<Set<string>>(new Set());

  const fail = useCallback((e: unknown) => {
    setErrorText(e instanceof ApiError && e.status === 0 ? t.errorService : t.error);
    setState("error");
  }, [t]);

  /** Show a result and fill the form with my earlier review, or the model's values. */
  const apply = useCallback((r: { item: ReviewItem | null; waiting: number | null }) => {
    if (r.waiting != null) setWaiting(r.waiting);
    const it = r.item;
    setItem(it);
    if (!it) { setState("empty"); return; }
    setBcs(it.my_review?.bcs_score != null ? fmt(it.my_review.bcs_score) : it.bcs_score != null ? fmt(it.bcs_score) : "");
    setBreed(it.my_review?.breed_slug ?? it.breed_slug ?? "");
    setNotes(it.my_review?.notes ?? "");
    setState("ready");
  }, []);

  /** The first result in the queue not skipped in this session (fetch only, no state). */
  const fetchNext = useCallback(async () => {
    const q = await api.reviewQueue(50);
    const first = q.items.find((x) => !skipped.current.has(x.id));
    return { item: first ? await api.reviewItem(first.id) : null, waiting: q.waiting };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = itemParam
      ? Promise.all([api.reviewItem(itemParam), api.reviewQueue(1)]).then(([item, q]) => ({ item, waiting: q.waiting }))
      : fetchNext();
    load.then((r) => { if (!cancelled) apply(r); }, (e) => { if (!cancelled) fail(e); });
    return () => { cancelled = true; };
  }, [itemParam, fetchNext, apply, fail]);

  async function submit(decision: "confirmed" | "corrected") {
    if (!item) return;
    const model = { bcs: item.bcs_score != null ? fmt(item.bcs_score) : "", breed: item.breed_slug ?? "" };
    if (decision === "corrected" && bcs === model.bcs && breed === model.breed) {
      setMessage({ kind: "error", text: t.mustChange });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await api.submitReview(item.id, decision === "confirmed"
        ? { decision, notes: notes.trim() || null }
        : { decision, bcs_score: bcs ? Number(bcs) : null, breed_slug: breed || null, notes: notes.trim() || null });
    } catch (e) {
      // the API explains review mistakes (422 etc.); otherwise a generic message
      setMessage({ kind: "error", text: e instanceof ApiError && e.status !== 0 && e.status < 500 ? e.message : t.errorSave });
      setBusy(false);
      return;
    }
    setMessage({ kind: "ok", text: t.savedNext });
    setState("loading");
    await fetchNext().then(apply, fail);
    setBusy(false);
  }

  async function skip() {
    if (!item) return;
    skipped.current.add(item.id);
    setMessage(null);
    setState("loading");
    await fetchNext().then(apply, fail);
  }

  async function download(format: "jsonl" | "csv") {
    try {
      const blob = await api.exportLabels(format);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `gopalan_review_labels.${format}`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setMessage({ kind: "error", text: t.error });
    }
  }

  const views = item ? VIEWS.filter((v) => item.photo_urls?.[v]) : [];
  const modelBcs = item?.bcs_score;
  const select = "min-h-12 w-full rounded-control border-2 border-line bg-surface px-3 text-base outline-none focus:border-forest";

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-4xl">{t.title}</h1>
          <p className="mt-1 max-w-3xl text-[16px] text-muted">{t.intro}</p>
        </div>
        {waiting != null && (
          <span className="rounded-full bg-soil-soft px-4 py-1.5 text-[15px] font-bold text-soil" aria-live="polite">
            {t.waiting.replace("{n}", String(waiting))}
          </span>
        )}
      </header>

      {message && (
        <p role={message.kind === "error" ? "alert" : "status"}
          className={`rounded-card p-4 font-semibold ${message.kind === "ok" ? "bg-forest-soft text-forest-dark" : "bg-surface text-thin"}`}>
          {message.text}
        </p>
      )}

      {state === "loading" && <p className="text-muted">{t.loading}</p>}
      {state === "error" && <p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{errorText}</p>}
      {state === "empty" && <p className="rounded-card bg-surface p-6 text-[17px] font-semibold">{t.empty}</p>}

      {state === "ready" && item && (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <section className="flex flex-col gap-3" aria-label={t.legend}>
            {views.length === 0 ? (
              <p className="rounded-card bg-surface p-5 text-muted">{t.noPhotos}</p>
            ) : (
              views.map((v) => (
                <figure key={v} className="flex flex-col gap-1.5">
                  <PointsPhoto url={item.photo_urls[v]!} alt={t[v]} points={item.points?.[v]} />
                  <figcaption className="text-[14px] font-semibold text-muted">{t[v]}</figcaption>
                </figure>
              ))
            )}
            <p className="text-[14px] text-muted">{t.legend}</p>
          </section>

          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-2 rounded-card bg-surface p-5">
              <p className="text-[14px] text-muted">{t.analysedOn.replace("{date}", formatDate(item.created_at, lang))}</p>
              <h2 className="text-[15px] font-bold uppercase tracking-wide text-muted">{t.modelSays}</h2>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] text-muted">{t.modelBcs}</span>
                <span className="text-right">
                  <span className="text-2xl font-extrabold tabular-nums">{modelBcs != null ? fmt(modelBcs) : t.noValue}</span>
                  {modelBcs != null && (
                    <span className={`ml-2 font-bold ${LABEL_TEXT[labelFor(farmerScore(modelBcs))]}`}>{labels[labelFor(farmerScore(modelBcs))]}</span>
                  )}
                  {item.bcs_confidence != null && (
                    <span className="block text-[13px] text-muted">{t.sure.replace("{pct}", String(Math.round(item.bcs_confidence * 100)))}</span>
                  )}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
                <span className="text-[15px] text-muted">{t.modelBreed}</span>
                <span className="text-right">
                  <span className="text-lg font-extrabold">{breedName(item.breed_slug, lang) ?? t.noValue}</span>
                  <span className="block text-[13px] text-muted">
                    {item.breed_unsure ? t.unsure : item.breed_confidence != null ? t.sure.replace("{pct}", String(Math.round(item.breed_confidence * 100))) : ""}
                  </span>
                </span>
              </div>
            </section>

            {item.my_review && (
              <p className="rounded-card bg-[#e3ecf5] p-4 text-[15px] font-semibold text-[#1e4e79]">
                {t.reviewedBefore.replace("{decision}", t[item.my_review.decision])}
              </p>
            )}

            <button type="button" disabled={busy} onClick={() => submit("confirmed")}
              className="min-h-14 rounded-control bg-forest px-5 text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-60">
              {busy ? t.saving : t.confirm}
            </button>

            <section className="flex flex-col gap-3 rounded-card bg-surface p-5">
              <h2 className="text-[17px] font-bold">{t.correctTitle}</h2>
              <label className="flex flex-col gap-1.5 text-[15px] font-bold">
                {t.yourBcs}
                <select value={bcs} onChange={(e) => { setBcs(e.target.value); setMessage(null); }} className={select}>
                  {!bcs && <option value="">{t.noValue}</option>}
                  {BCS_STEPS.map((s) => (
                    <option key={s} value={fmt(s)}>{fmt(s)} · {labels[labelFor(farmerScore(s))]}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-[15px] font-bold">
                {t.yourBreed}
                <select value={breed} onChange={(e) => { setBreed(e.target.value); setMessage(null); }} className={select}>
                  {!breed && <option value="">{t.noValue}</option>}
                  {(["cow", "buffalo"] as const).map((sp) => (
                    <optgroup key={sp} label={sp === "cow" ? t.cattle : t.buffalo}>
                      {breedsFor(sp).map((b) => <option key={b.slug} value={b.slug}>{lang === "hi" ? b.hi : b.en}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-[15px] font-bold">
                {t.notes}
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={2000} placeholder={t.notesHint}
                  className="w-full rounded-control border-2 border-line bg-surface px-3 py-2 text-base font-normal outline-none focus:border-forest" />
              </label>
              <button type="button" disabled={busy} onClick={() => submit("corrected")}
                className="min-h-12 rounded-control border-2 border-forest bg-surface px-5 font-bold text-forest hover:bg-forest-soft disabled:opacity-60">
                {t.saveCorrection}
              </button>
            </section>

            <button type="button" disabled={busy} onClick={skip}
              className="min-h-12 self-start rounded-control px-2 font-bold text-muted underline-offset-4 hover:underline disabled:opacity-60">
              {t.skip}
            </button>
          </div>
        </div>
      )}

      <section className="flex flex-col gap-2 rounded-card bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[17px] font-bold">{t.exportTitle}</h2>
          <p className="text-[14px] text-muted">{t.exportHint}</p>
        </div>
        <div className="flex gap-2">
          {(["jsonl", "csv"] as const).map((f) => (
            <button key={f} type="button" onClick={() => download(f)}
              className="min-h-12 rounded-control border-2 border-line px-5 font-bold hover:border-forest">{t[f]}</button>
          ))}
        </div>
      </section>
    </div>
  );
}
