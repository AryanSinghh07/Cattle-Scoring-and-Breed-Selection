"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { MessagePhotos, PhotoPicker } from "@/components/photo-attach";
import type { Dictionary } from "@/i18n";
import { formatDate } from "@/lib/bcs";
import type { PreparedPhoto } from "@/lib/photos";
import { useRequireSession } from "@/lib/session";
import { BODY_MAX, getTicket, markRead, removePhotos, reply, setStatus, uploadPhotos, type Message, type Ticket } from "@/lib/tickets";
import { StatusChip, VetNotice, categoryLabel } from "../ticket-ui";

type T = Dictionary["tickets"];

const time = (iso: string, lang: string) =>
  new Date(iso).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function TicketView({ lang, id, t }: { lang: string; id: string; t: T }) {
  const session = useRequireSession(lang, `/${lang}/help/${id}`);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<PreparedPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState(false);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getTicket(id).then(
      (res) => {
        if (cancelled) return;
        if (!res) return setState("missing");
        setTicket(res.ticket);
        setMessages(res.messages);
        setState("ready");
        if (res.ticket.user_unread) markRead(id).catch(() => undefined);
      },
      () => !cancelled && setState("error"),
    );
    return () => { cancelled = true; };
  }, [userId, id]);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = String(new FormData(e.currentTarget).get("body") ?? text).trim();
    if ((!body && photos.length === 0) || !ticket || !session) return;
    setBusy(true);
    setSendError(false);
    let paths: string[] = [];
    try {
      paths = await uploadPhotos(session.user.id, photos);
      const m = await reply(ticket.id, body, paths);
      setMessages((list) => [...list, m]);
      setTicket({ ...ticket, status: "open", last_message_at: m.created_at });
      setText("");
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([]);
    } catch {
      await removePhotos(paths);
      setSendError(true);
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status: "open" | "closed") {
    if (!ticket) return;
    setBusy(true);
    try {
      await setStatus(ticket.id, status);
      setTicket({ ...ticket, status });
    } catch {
      setSendError(true);
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <Link href={`/${lang}/help`} className="flex items-center gap-1.5 self-start text-[15px] font-bold text-forest no-underline">
      <ArrowLeftIcon size={18} /> {t.back}
    </Link>
  );
  const wrap = (children: React.ReactNode) => <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">{back}{children}</div>;

  if (!session || state === "loading") return wrap(<p className="text-muted">{t.loading}</p>);
  if (state === "missing") return wrap(<p role="alert" className="rounded-card bg-surface p-5 font-semibold">{t.notFound}</p>);
  if (state === "error" || !ticket) return wrap(<p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{t.error}</p>);

  const closed = ticket.status === "closed";

  return wrap(
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={ticket.status} t={t} />
          <span className="text-[14px] font-semibold text-muted">{categoryLabel(ticket.category, t)}</span>
        </div>
        <h1 className="text-2xl font-extrabold leading-tight md:text-3xl">{ticket.subject}</h1>
        <p className="text-[14px] text-muted">{t.asked.replace("{date}", formatDate(ticket.created_at, lang))}</p>
      </header>

      {ticket.category === "health" && !closed && <VetNotice text={t.healthWarning} t={t} />}

      {ticket.analysis_id && (
        <Link href={`/${lang}/analyses/${ticket.analysis_id}`}
          className="flex items-center justify-between gap-3 rounded-card bg-surface p-4 text-ink no-underline hover:bg-forest-soft">
          <span className="text-[15px] font-semibold">{t.attached}</span>
          <span className="text-[15px] font-bold text-forest">{t.viewResult}</span>
        </Link>
      )}

      <ol className="flex flex-col gap-3" aria-label={ticket.subject}>
        {messages.map((m) => (
          <li key={m.id} className={`flex flex-col gap-1 ${m.from_staff ? "items-start" : "items-end"}`}>
            <span className="px-1 text-[13px] font-semibold text-muted">
              {m.from_staff ? t.team : t.you} · {time(m.created_at, lang)}
            </span>
            {m.body.trim() && <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[16px] leading-relaxed ${
              m.from_staff ? "rounded-tl-sm bg-surface shadow-[0_2px_10px_rgba(30,42,30,0.06)]" : "rounded-tr-sm bg-forest-soft"}`}>
              {m.body}
            </p>}
            <MessagePhotos paths={m.attachments ?? []} t={t} align={m.from_staff ? "start" : "end"} />
          </li>
        ))}
      </ol>

      {closed ? (
        <div className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
          <p className="text-[15px] text-muted">{t.closedNote}</p>
          <button type="button" disabled={busy} onClick={() => changeStatus("open")}
            className="min-h-12 rounded-control border-2 border-line px-5 font-bold hover:border-forest disabled:opacity-60">{t.reopen}</button>
        </div>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-3 rounded-card bg-surface p-4 md:p-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-[16px] font-bold">{t.reply}</span>
            <textarea name="body" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={BODY_MAX}
              placeholder={t.replyPlaceholder}
              className="w-full rounded-control border-2 border-line bg-surface px-4 py-3 text-base leading-relaxed outline-none focus:border-forest" />
          </label>
          <PhotoPicker t={t} photos={photos} onChange={setPhotos} disabled={busy} />
          {sendError && <p role="alert" className="font-semibold text-thin">{t.errorSend}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button type="button" disabled={busy} onClick={() => changeStatus("closed")}
              className="min-h-12 rounded-control border-2 border-line px-5 font-bold hover:border-forest disabled:opacity-60">{t.closeTicket}</button>
            <button type="submit" disabled={busy || (!text.trim() && photos.length === 0)}
              className="min-h-12 rounded-control bg-forest px-6 font-bold text-white hover:bg-forest-dark disabled:opacity-60">
              {busy ? t.sending : t.send}
            </button>
          </div>
        </form>
      )}
    </>,
  );
}
