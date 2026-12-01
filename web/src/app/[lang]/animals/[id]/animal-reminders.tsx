"use client";

import { useState } from "react";
import { ReminderForm } from "@/components/reminder-form";
import { DoneHistory, DoneNotice, ReminderItem, useReminders } from "@/components/reminder-list";
import { SuggestedReminders } from "@/components/suggested-reminders";
import type { Dictionary } from "@/i18n";
import type { Animal } from "@/lib/api";
import type { Reminder } from "@/lib/reminders";
import { useSession } from "@/lib/session";

/** Open reminders of one animal, with an add form and suggested schedules. */
export function AnimalReminders({ lang, t, ta, ts, animal, appName }: {
  lang: string; t: Dictionary["reminders"]; ta: Dictionary["animals"]; ts: Dictionary["schedules"];
  animal: Animal; appName: string;
}) {
  const { session } = useSession();
  const rem = useReminders(session?.user.id, animal.id);
  const { list } = rem;
  const [panel, setPanel] = useState<"none" | "add" | "suggest">("none");
  const [template, setTemplate] = useState<Reminder | undefined>();

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">{t.forAnimal}</h2>
        {panel === "none" && (
          <div className="flex flex-wrap gap-4">
            <button type="button" onClick={() => setPanel("suggest")} className="font-bold text-forest">✦ {ts.open}</button>
            <button type="button" onClick={() => { setTemplate(undefined); setPanel("add"); }} className="font-bold text-forest">+ {t.add}</button>
          </div>
        )}
      </div>
      {rem.done && panel === "none" && (
        <DoneNotice done={rem.done} lang={lang} t={t} onUndo={rem.undo} onClose={rem.dismiss}
          onAddNext={() => { setTemplate(rem.done!.before); rem.dismiss(); setPanel("add"); }} />
      )}
      {panel === "add" && (
        <div className="rounded-card border-2 border-line">
          <ReminderForm key={template?.id ?? "new"} t={t} ta={ta} animals={[animal]} fixedAnimal={animal.id} template={template}
            onCancel={() => setPanel("none")}
            onSaved={(r) => { setPanel("none"); rem.changed(r); }} />
        </div>
      )}
      {panel === "suggest" && (
        <SuggestedReminders lang={lang} t={ts} animal={animal} onClose={() => setPanel("none")}
          onAdded={rem.added} />
      )}
      {list === null ? null : list.length === 0 ? (
        panel === "none" && <p className="text-[15px] text-muted">{t.noneForAnimal}</p>
      ) : (
        <ul className="flex flex-col gap-2 [&>li]:border-2 [&>li]:border-[#efe8da]">
          {list.map((r) => (
            <ReminderItem key={r.id} r={r} lang={lang} t={t} ta={ta} animals={[animal]} appName={appName} showAnimal={false}
              onChanged={rem.changed} onDone={rem.onDone} onRemoved={rem.removed} />
          ))}
        </ul>
      )}
      {rem.log && <DoneHistory log={rem.log} lang={lang} t={t} ta={ta} animals={[animal]} showAnimal={false} />}
    </section>
  );
}
