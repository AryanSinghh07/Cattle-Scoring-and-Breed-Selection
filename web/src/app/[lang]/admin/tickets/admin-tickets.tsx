"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { formatDate } from "@/lib/bcs";
import { CATEGORIES, adminList, type AdminTicket, type Category, type Status } from "@/lib/tickets";
import { StatusChip, categoryLabel } from "../../help/ticket-ui";

type T = Dictionary["admin"];
type TT = Dictionary["tickets"];

const STATUSES: Status[] = ["open", "answered", "closed"];

export function AdminTickets({ lang, t, tt }: { lang: string; t: T; tt: TT }) {
  const [status, setStatus] = useState<Status | "all">("open");
  const [category, setCategory] = useState<Category | "all">("all");
  const [query, setQuery] = useState("");
  const [list, setList] = useState<AdminTicket[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminList({ status, category }).then(
      (rows) => { if (!cancelled) { setList(rows); setError(false); } },
      () => { if (!cancelled) setError(true); },
    );
    return () => { cancelled = true; };
  }, [status, category]);

  const q = query.trim().toLowerCase();
  const shown = (list ?? []).filter((x) => !q || `${x.subject} ${x.owner?.full_name ?? ""}`.toLowerCase().includes(q));
  const waiting = (list ?? []).filter((x) => x.status === "open").length;
  const select = "min-h-12 rounded-control border-2 border-line bg-surface px-3 text-base outline-none focus:border-forest";

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="text-[16px] text-muted">{t.intro}</p>
      </header>

      <div className="grid gap-3 rounded-card bg-surface p-4 md:grid-cols-[1fr_1fr_2fr] md:p-5">
        <label className="flex flex-col gap-1 text-[14px] font-bold">
          {t.status}
          <select value={status} onChange={(e) => { setList(null); setStatus(e.target.value as Status | "all"); }} className={select}>
            <option value="all">{t.all}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{tt[`status_${s}`]}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[14px] font-bold">
          {t.topic}
          <select value={category} onChange={(e) => { setList(null); setCategory(e.target.value as Category | "all"); }} className={select}>
            <option value="all">{t.all}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c, tt)}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[14px] font-bold">
          {t.search}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className={select} />
        </label>
      </div>

      {error ? (
        <p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{tt.error}</p>
      ) : list === null ? (
        <p className="text-muted">{tt.loading}</p>
      ) : (
        <>
          {status !== "closed" && status !== "answered" && (
            <p className="text-[15px] font-bold text-soil" aria-live="polite">{t.waiting.replace("{n}", String(waiting))}</p>
          )}
          {shown.length === 0 ? (
            <p className="rounded-card bg-surface p-5 text-muted">{t.none}</p>
          ) : (
            <div className="overflow-hidden rounded-card bg-surface">
              <div className="hidden grid-cols-[2.2fr_1.2fr_1.1fr_1fr_0.9fr] gap-3 border-b-2 border-line px-5 py-3 text-[13px] font-bold uppercase tracking-wide text-muted md:grid">
                <span>{t.question}</span><span>{t.from}</span><span>{t.topic}</span><span>{t.status}</span><span>{t.lastActivity}</span>
              </div>
              <ul>
                {shown.map((x) => (
                  <li key={x.id} className="border-b border-line last:border-0">
                    <Link href={`/${lang}/admin/tickets/${x.id}`}
                      className="grid gap-1.5 px-4 py-3.5 text-ink no-underline hover:bg-forest-soft md:grid-cols-[2.2fr_1.2fr_1.1fr_1fr_0.9fr] md:items-center md:gap-3 md:px-5">
                      <span className="font-bold leading-snug">
                        {x.subject}
                        {x.sent_to_review_at && <span className="ml-2 rounded-full bg-[#e3ecf5] px-2 py-0.5 text-[12px] font-bold text-[#1e4e79]">{t.sendToReview}</span>}
                      </span>
                      <span className="text-[15px]">{x.owner?.full_name || t.unnamed}</span>
                      <span className="text-[14px] text-muted">{categoryLabel(x.category, tt)}</span>
                      <span><StatusChip status={x.status} t={tt} /></span>
                      <span className="text-[14px] text-muted">{formatDate(x.last_message_at, lang)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
