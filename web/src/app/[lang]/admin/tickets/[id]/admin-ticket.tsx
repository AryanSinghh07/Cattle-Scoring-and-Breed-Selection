"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { MessagePhotos, PhotoPicker } from "@/components/photo-attach";
import type { Dictionary } from "@/i18n";
import { formatDate } from "@/lib/bcs";
import type { PreparedPhoto } from "@/lib/photos";
import { breedName } from "@/lib/breeds";
import {
  BODY_MAX, adminGet, adminSetStatus, removePhotos, reply, sendToReview, uploadPhotos,
  type AdminTicket as Ticket, type LinkedAnalysis, type Message, type Status,
} from "@/lib/tickets";
import { StatusChip, categoryLabel } from "../../../help/ticket-ui";

type T = Dictionary["admin"];
type TT = Dictionary["tickets"];

const STATUSES: Status[] = ["open", "answered", "closed"];
const time = (iso: string, lang: string) =>
  new Date(iso).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function AdminTicket({ lang, id, t, tt }: { lang: string; id: string; t: T; tt: TT }) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [analysis, setAnalysis] = useState<LinkedAnalysis | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<PreparedPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminGet(id).then(
      (res) => {
        if (cancelled) return;
        if (!res) return setState("missing");
        setTicket(res.ticket);
        setMessages(res.messages);
        setAnalysis(res.analysis);
        setState("ready");
      },
      () => !cancelled && setState("error"),
    );
    return () => { cancelled = true; };
  }, [id]);

  /** Run a change; on failure show an error and keep the screen as it was. */
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setSaveError(false);
    try {
      await fn();
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <Link href={`/${lang}/admin/tickets`} className="flex items-center gap-1.5 self-start text-[15px] font-bold text-forest no-underline">
      <ArrowLeftIcon size={18} /> {t.back}
    </Link>
  );
  const wrap = (children: React.ReactNode) => <div className="flex flex-col gap-5">{back}{children}</div>;
  if (state === "loading") return wrap(<p className="text-muted">{tt.loading}</p>);
  if (state === "missing") return wrap(<p role="alert" className="rounded-card bg-surface p-5 font-semibold">{tt.notFound}</p>);
  if (state === "error" || !ticket) return wrap(<p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{tt.error}</p>);

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = String(new FormData(e.currentTarget).get("body") ?? text).trim();
    if (!body && photos.length === 0) return;
    run(async () => {
      // the team's photos go into the owner's folder, so the owner can see them
      const paths = await uploadPhotos(ticket.owner_id, photos);
      try {
        const m = await reply(ticket.id, body, paths);
        setMessages((list) => [...list, m]);
      } catch (e) {
        await removePhotos(paths);
        throw e;
      }
      setTicket({ ...ticket, status: "answered", user_unread: true, last_message_at: new Date().toISOString() });
      setText("");
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([]);
    });
  };

  return wrap(
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={ticket.status} t={tt} />
            <span className="text-[14px] font-semibold text-muted">{categoryLabel(ticket.category, tt)}</span>
          </div>
          <h1 className="text-2xl font-extrabold leading-tight md:text-3xl">{ticket.subject}</h1>
          <p className="text-[14px] text-muted">{tt.asked.replace("{date}", formatDate(ticket.created_at, lang))}</p>
        </header>

        <ol className="flex flex-col gap-3" aria-label={ticket.subject}>
          {messages.map((m) => (
            <li key={m.id} className={`flex flex-col gap-1 ${m.from_staff ? "items-end" : "items-start"}`}>
              <span className="px-1 text-[13px] font-semibold text-muted">
                {m.from_staff ? t.team : ticket.owner?.full_name || t.user} · {time(m.created_at, lang)}
              </span>
              {m.body.trim() && <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[16px] leading-relaxed ${
                m.from_staff ? "rounded-tr-sm bg-forest-soft" : "rounded-tl-sm bg-surface shadow-[0_2px_10px_rgba(30,42,30,0.06)]"}`}>
                {m.body}
              </p>}
              <MessagePhotos paths={m.attachments ?? []} t={tt} align={m.from_staff ? "end" : "start"} />
            </li>
          ))}
        </ol>

        <form onSubmit={send} className="flex flex-col gap-3 rounded-card bg-surface p-4 md:p-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-[16px] font-bold">{t.replyAsTeam}</span>
            <textarea name="body" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={BODY_MAX}
              className="w-full rounded-control border-2 border-line bg-surface px-4 py-3 text-base leading-relaxed outline-none focus:border-forest" />
          </label>
          <PhotoPicker t={tt} photos={photos} onChange={setPhotos} disabled={busy} />
          <p className="text-[14px] text-muted">{t.replyHint}</p>
          <button type="submit" disabled={busy || (!text.trim() && photos.length === 0)}
            className="min-h-12 self-end rounded-control bg-forest px-6 font-bold text-white hover:bg-forest-dark disabled:opacity-60">{t.send}</button>
        </form>
      </div>

      <aside className="flex flex-col gap-4">
        {saveError && <p role="alert" className="rounded-card bg-surface p-4 font-semibold text-thin">{t.errorSave}</p>}

        <section className="flex flex-col gap-2 rounded-card bg-surface p-5">
          <h2 className="text-[15px] font-bold uppercase tracking-wide text-muted">{t.from}</h2>
          <p className="text-[17px] font-bold">{ticket.owner?.full_name || t.unnamed}</p>
          {ticket.owner?.username && <p className="text-[15px] font-semibold text-muted">@{ticket.owner.username}</p>}
          {ticket.owner?.phone && (
            <a href={`tel:${ticket.owner.phone}`} className="font-semibold text-forest">{t.phone}: {ticket.owner.phone}</a>
          )}
        </section>

        <section className="flex flex-col gap-2 rounded-card bg-surface p-5">
          <label className="flex flex-col gap-1.5 text-[15px] font-bold">
            {t.status}
            <select value={ticket.status} disabled={busy}
              onChange={(e) => {
                const status = e.target.value as Status;
                run(async () => { await adminSetStatus(ticket.id, status); setTicket({ ...ticket, status }); });
              }}
              className="min-h-12 rounded-control border-2 border-line bg-surface px-3 text-base outline-none focus:border-forest">
              {STATUSES.map((s) => <option key={s} value={s}>{tt[`status_${s}`]}</option>)}
            </select>
          </label>
        </section>

        <section className="flex flex-col gap-3 rounded-card bg-surface p-5">
          <h2 className="text-[15px] font-bold uppercase tracking-wide text-muted">{t.attached}</h2>
          {!ticket.analysis_id ? (
            <p className="text-[15px] text-muted">{t.noAttachment}</p>
          ) : !analysis ? (
            <p className="text-[15px] text-muted">{t.notReadable}</p>
          ) : (
            <>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
                <dt className="text-muted">{t.bcs}</dt><dd className="font-bold">{analysis.bcs_score ?? "–"}</dd>
                <dt className="text-muted">{t.breed}</dt><dd className="font-bold">{breedName(analysis.breed_slug, lang) ?? "–"}</dd>
                <dt className="text-muted">{t.savedOn}</dt><dd className="font-bold">{formatDate(analysis.created_at, lang)}</dd>
              </dl>
              {!analysis.photo_consent ? (
                <p className="text-[15px] text-muted">{t.noPhotos}</p>
              ) : ticket.sent_to_review_at ? (
                <p className="rounded-control bg-[#e3ecf5] px-4 py-3 text-[15px] font-semibold text-[#1e4e79]">
                  {t.sentToReview.replace("{date}", formatDate(ticket.sent_to_review_at, lang))}
                </p>
              ) : (
                <>
                  <button type="button" disabled={busy}
                    onClick={() => run(async () => { const at = await sendToReview(ticket.id); setTicket({ ...ticket, sent_to_review_at: at }); })}
                    className="min-h-12 rounded-control bg-[#1e4e79] px-5 font-bold text-white hover:bg-[#163a5b] disabled:opacity-60">
                    {t.sendToReview}
                  </button>
                  <p className="text-[14px] text-muted">{t.reviewHint}</p>
                </>
              )}
              {analysis.photo_consent && (
                <Link href={`/${lang}/review?item=${analysis.id}`} className="font-bold text-forest">{t.openInReview}</Link>
              )}
            </>
          )}
        </section>
      </aside>
    </div>,
  );
}
