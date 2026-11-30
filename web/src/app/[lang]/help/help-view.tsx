"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, HelpIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import { formatDate } from "@/lib/bcs";
import { useSession } from "@/lib/session";
import { listMine, type Ticket } from "@/lib/tickets";
import { StatusChip, VetNotice, categoryLabel } from "./ticket-ui";

type T = Dictionary["tickets"];

export function HelpView({ lang, t }: { lang: string; t: T }) {
  const { session, configured } = useSession();
  const [list, setList] = useState<Ticket[] | null>(null);
  const [error, setError] = useState(false);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    listMine(userId).then(setList, () => { setList([]); setError(true); });
  }, [userId]);

  const newLink = (
    <Link href={`/${lang}/help/new`}
      className="flex min-h-12 items-center justify-center rounded-control bg-forest px-5 font-bold text-white no-underline hover:bg-forest-dark">
      + {t.newTicket}
    </Link>
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-4xl">{t.title}</h1>
          <p className="mt-1 text-[16px] text-muted">{t.intro}</p>
        </div>
        {session && newLink}
      </header>

      <VetNotice text={t.emergency} t={t} />

      <Link href={`/${lang}/faq`}
        className="group flex items-center justify-between gap-3 rounded-card bg-surface p-5 text-ink no-underline transition hover:bg-forest-soft">
        <span className="flex items-center gap-3">
          <HelpIcon size={28} className="shrink-0 text-forest" />
          <span className="flex flex-col">
            <span className="text-[17px] font-extrabold">{t.faqTitle}</span>
            <span className="text-[15px] text-muted">{t.faqText}</span>
          </span>
        </span>
        <ArrowRightIcon size={20} className="shrink-0 text-muted transition group-hover:translate-x-0.5" />
      </Link>

      <section className="flex flex-col gap-3" aria-labelledby="my-tickets">
        <h2 id="my-tickets" className="text-xl font-extrabold">{t.myTickets}</h2>
        {!configured || session === undefined ? (
          <p className="text-muted">{t.loading}</p>
        ) : !session ? (
          <div className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
            <p className="text-[16px]">{t.signInText}</p>
            <Link href={`/${lang}/sign-in?next=/${lang}/help`}
              className="flex min-h-12 items-center rounded-control bg-forest px-5 font-bold text-white no-underline hover:bg-forest-dark">{t.signIn}</Link>
          </div>
        ) : list === null ? (
          <p className="text-muted">{t.loading}</p>
        ) : error ? (
          <p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{t.error}</p>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
            <p className="text-[16px] text-muted">{t.none}</p>
            {newLink}
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {list.map((x) => (
              <li key={x.id}>
                <Link href={`/${lang}/help/${x.id}`}
                  className="flex flex-col gap-1.5 rounded-card bg-surface p-4 text-ink no-underline shadow-[0_2px_10px_rgba(30,42,30,0.06)] transition hover:bg-forest-soft md:p-5">
                  <span className="flex flex-wrap items-center gap-2">
                    <StatusChip status={x.status} t={t} />
                    {x.user_unread && (
                      <span className="flex items-center gap-1.5 rounded-full bg-forest px-3 py-0.5 text-[13px] font-bold text-white">
                        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-white" />
                        {t.newReply}
                      </span>
                    )}
                    <span className="text-[13px] font-semibold text-muted">{categoryLabel(x.category, t)}</span>
                  </span>
                  <span className={`text-[17px] leading-snug ${x.user_unread ? "font-extrabold" : "font-bold"}`}>{x.subject}</span>
                  <span className="text-[14px] text-muted">{formatDate(x.last_message_at, lang)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
