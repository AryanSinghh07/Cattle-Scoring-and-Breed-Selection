"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import { PushToggle } from "@/components/push-toggle";
import { ReminderForm } from "@/components/reminder-form";
import { DoneHistory, DoneNotice, groupReminders, ReminderItem, useReminders } from "@/components/reminder-list";
import type { Dictionary } from "@/i18n";
import { api, type Animal } from "@/lib/api";
import type { Reminder } from "@/lib/reminders";
import { useSession } from "@/lib/session";

type T = Dictionary["reminders"];
type Ta = Dictionary["animals"];

export function RemindersView({ lang, t, ta, tp, appName, animalParam }: {
  lang: string; t: T; ta: Ta; tp: Dictionary["push"]; appName: string; animalParam: string | null;
}) {
  const { session, configured } = useSession();
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [adding, setAdding] = useState(!!animalParam);
  const [template, setTemplate] = useState<Reminder | undefined>();

  const userId = session?.user.id;
  const rem = useReminders(userId);
  const { list, error } = rem;
  useEffect(() => {
    if (!userId) return;
    api.listAnimals().then(setAnimals, () => undefined);
  }, [userId]);

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="mt-1 max-w-2xl text-[16px] text-muted">{t.intro}</p>
      </div>
      {session && !adding && (
        <button type="button" onClick={() => { setTemplate(undefined); setAdding(true); }}
          className="min-h-12 rounded-control bg-forest px-5 font-bold text-white hover:bg-forest-dark">+ {t.add}</button>
      )}
    </div>
  );

  if (!configured || session === undefined) return <div className="flex flex-col gap-5">{header}<p className="text-muted">{t.loading}</p></div>;

  if (!session) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <section className="flex flex-col items-start gap-3 rounded-card bg-surface p-6">
          <BellIcon size={32} className="text-forest" />
          <p className="text-[16px]">{t.signIn}</p>
          <Link href={`/${lang}/sign-in?next=/${lang}/reminders`}
            className="flex min-h-12 items-center rounded-control bg-forest px-5 font-bold text-white no-underline hover:bg-forest-dark">{t.signInCta}</Link>
        </section>
      </div>
    );
  }

  const groups = list ? groupReminders(list) : null;
  const item = (r: Reminder) => (
    <ReminderItem key={r.id} r={r} lang={lang} t={t} ta={ta} animals={animals} appName={appName}
      onChanged={rem.changed} onDone={rem.onDone} onRemoved={rem.removed} />
  );
  const section = (title: string, items: Reminder[], tone = "") => items.length > 0 && (
    <section className="flex flex-col gap-3">
      <h2 className={`text-[15px] font-bold uppercase tracking-wide ${tone || "text-muted"}`}>{title} · {items.length}</h2>
      <ul className="flex flex-col gap-3">{items.map(item)}</ul>
    </section>
  );

  return (
    <div className="flex flex-col gap-6">
      {header}
      <PushToggle lang={lang} t={tp} />
      {rem.done && !adding && (
        <DoneNotice done={rem.done} lang={lang} t={t} onUndo={rem.undo} onClose={rem.dismiss}
          onAddNext={() => { setTemplate(rem.done!.before); rem.dismiss(); setAdding(true); }} />
      )}
      {adding && (
        <div className="md:max-w-2xl">
          <ReminderForm key={template?.id ?? "new"} t={t} ta={ta} animals={animals} defaultAnimal={animalParam} template={template}
            onCancel={() => setAdding(false)}
            onSaved={(r) => { setAdding(false); rem.changed(r); }} />
        </div>
      )}
      {error && <p role="alert" className="rounded-card bg-surface p-5 font-semibold text-thin">{t.errorGeneric}</p>}
      {!groups ? (
        <p className="text-muted">{t.loading}</p>
      ) : list!.length === 0 && !error ? (
        <section className="flex flex-col items-center gap-3 rounded-card bg-surface p-8 text-center">
          <BellIcon size={36} className="text-forest" />
          <p className="text-[16px] text-muted">{t.empty}</p>
        </section>
      ) : (
        <>
          {section(t.overdue, groups.overdue, "text-thin")}
          {groups.dueToday.length ? section(t.today, groups.dueToday, "text-forest-dark")
            : <p className="text-[15px] text-muted">{t.today}: {t.nothingToday}</p>}
          {section(t.upcoming, groups.upcoming)}
        </>
      )}
      {rem.log && <DoneHistory log={rem.log} lang={lang} t={t} ta={ta} animals={animals} />}
      <p className="rounded-2xl bg-[#e3ecf5] p-4 text-[14px] leading-relaxed text-[#1e4e79]">{t.calendarTip}</p>
    </div>
  );
}
