"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { PhotoPicker } from "@/components/photo-attach";
import type { Dictionary } from "@/i18n";
import { formatDate } from "@/lib/bcs";
import type { PreparedPhoto } from "@/lib/photos";
import { useRequireSession } from "@/lib/session";
import {
  BODY_MAX, CATEGORIES, SUBJECT_MAX, SUBJECT_MIN,
  attachableAnalyses, createTicket, isCategory, removePhotos, uploadPhotos, type AttachableAnalysis, type Category,
} from "@/lib/tickets";
import { VetNotice, categoryLabel } from "../ticket-ui";

type T = Dictionary["tickets"];

export function NewTicket({ lang, t, categoryParam, analysisParam }: {
  lang: string; t: T; categoryParam: string | null; analysisParam: string | null;
}) {
  const next = `/${lang}/help/new${categoryParam || analysisParam ? `?${new URLSearchParams({
    ...(categoryParam ? { category: categoryParam } : {}), ...(analysisParam ? { analysis: analysisParam } : {}),
  })}` : ""}`;
  const session = useRequireSession(lang, next);
  const router = useRouter();

  const [category, setCategory] = useState<Category | null>(isCategory(categoryParam) ? categoryParam : null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [analysisId, setAnalysisId] = useState<string>(analysisParam ?? "");
  const [analyses, setAnalyses] = useState<AttachableAnalysis[] | null>(null);
  const [photos, setPhotos] = useState<PreparedPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: "category" | "subject" | "body" | "send"; text: string } | null>(null);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    attachableAnalyses(userId).then(setAnalyses, () => setAnalyses([]));
  }, [userId]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Read what is in the form (text typed before the page finished loading isn't in state yet).
    const fd = new FormData(e.currentTarget);
    const cat = fd.get("category");
    const subj = String(fd.get("subject") ?? subject);
    const text = String(fd.get("body") ?? body);
    const chosen = isCategory(cat) ? cat : category;
    if (!chosen) return setError({ field: "category", text: t.category });
    if (subj.trim().length < SUBJECT_MIN) return setError({ field: "subject", text: t.errorSubject.replace("{min}", String(SUBJECT_MIN)) });
    if (!text.trim()) return setError({ field: "body", text: t.errorBody });
    setBusy(true);
    setError(null);
    let paths: string[] = [];
    try {
      paths = await uploadPhotos(session!.user.id, photos);
      const id = await createTicket({ category: chosen, subject: subj, body: text, analysisId: analysisId || null, attachments: paths });
      router.push(`/${lang}/help/${id}`);
    } catch {
      await removePhotos(paths);
      setError({ field: "send", text: t.errorSend });
      setBusy(false);
    }
  }

  const back = (
    <Link href={`/${lang}/help`} className="flex items-center gap-1.5 self-start text-[15px] font-bold text-forest no-underline">
      <ArrowLeftIcon size={18} /> {t.title}
    </Link>
  );
  if (!session) return <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">{back}<p className="text-muted">{t.loading}</p></div>;

  const fieldError = (f: "category" | "subject" | "body") =>
    error?.field === f ? <p role="alert" className="text-[15px] font-semibold text-thin">{error.text}</p> : null;
  const input = "w-full rounded-control border-2 border-line bg-surface px-4 text-base outline-none focus:border-forest";
  const analysisLabel = (a: AttachableAnalysis) =>
    [formatDate(a.created_at, lang), a.animal?.name || a.animal?.tag_id, a.bcs_score != null ? `BCS ${a.bcs_score}` : null].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {back}
      <h1 className="text-2xl font-extrabold md:text-4xl">{t.newTitle}</h1>

      <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-card bg-surface p-5 md:p-6">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[17px] font-bold">{t.category}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {CATEGORIES.map((c) => (
              <label key={c}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control border-2 px-4 py-2 text-[16px] font-semibold ${category === c ? "border-forest bg-forest-soft" : "border-line"}`}>
                <input type="radio" name="category" value={c} checked={category === c}
                  onChange={() => { setCategory(c); setError(null); }} className="h-5 w-5 accent-[#2f5d3a]" />
                {categoryLabel(c, t)}
              </label>
            ))}
          </div>
          {fieldError("category")}
        </fieldset>

        {category === "health" && <VetNotice text={t.healthWarning} t={t} />}

        <label className="flex flex-col gap-1.5">
          <span className="text-[17px] font-bold">{t.subject}</span>
          <input name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={SUBJECT_MAX} placeholder={t.subjectHint}
            aria-invalid={error?.field === "subject"} className={`${input} min-h-13`} />
          {fieldError("subject")}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[17px] font-bold">{t.message}</span>
          <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={BODY_MAX} rows={6} placeholder={t.messageHint}
            aria-invalid={error?.field === "body"} className={`${input} py-3 leading-relaxed`} />
          <span className="self-end text-[13px] text-muted">{t.chars.replace("{n}", String(body.length)).replace("{max}", String(BODY_MAX))}</span>
          {fieldError("body")}
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-[17px] font-bold">{t.photos}</span>
          <PhotoPicker t={t} photos={photos} onChange={setPhotos} disabled={busy} />
          <span className="text-[14px] text-muted">{t.photosHint}</span>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-[17px] font-bold">{t.attach}</span>
          {analyses === null ? (
            <span className="text-muted">{t.loading}</span>
          ) : analyses.length === 0 ? (
            <span className="text-[15px] text-muted">{t.noAnalyses}</span>
          ) : (
            <select value={analysisId} onChange={(e) => setAnalysisId(e.target.value)} className={`${input} min-h-13`}>
              <option value="">{t.attachNone}</option>
              {analyses.map((a) => <option key={a.id} value={a.id}>{analysisLabel(a)}</option>)}
            </select>
          )}
          <span className="text-[14px] text-muted">{t.attachHint}</span>
        </label>

        {error?.field === "send" && <p role="alert" className="font-semibold text-thin">{error.text}</p>}
        <button type="submit" disabled={busy}
          className="min-h-14 rounded-control bg-forest px-6 text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-60">
          {busy ? (photos.length ? t.uploading : t.sending) : t.send}
        </button>
      </form>
    </div>
  );
}
