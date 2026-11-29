"use client";

import { useEffect, useState } from "react";
import { ReminderForm } from "@/components/reminder-form";
import { applyChange, ReminderItem } from "@/components/reminder-list";
import { SuggestedReminders } from "@/components/suggested-reminders";
import type { Dictionary } from "@/i18n";
import type { Animal } from "@/lib/api";
import { listOpen, type Reminder } from "@/lib/reminders";

/** Open reminders of one animal, with an add form and suggested schedules. */
export function AnimalReminders({ lang, t, ta, ts, animal, appName }: {
  lang: string; t: Dictionary["reminders"]; ta: Dictionary["animals"]; ts: Dictionary["schedules"];
  animal: Animal; appName: string;
}) {
  const [list, setList] = useState<Reminder[] | null>(null);
  const [panel, setPanel] = useState<"none" | "add" | "suggest">("none");

  useEffect(() => {
    listOpen(animal.id).then(setList, () => setList([]));
  }, [animal.id]);

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">{t.forAnimal}</h2>
        {panel === "none" && (
          <div className="flex flex-wrap gap-4">
            <button type="button" onClick={() => setPanel("suggest")} className="font-bold text-forest">✦ {ts.open}</button>
            <button type="button" onClick={() => setPanel("add")} className="font-bold text-forest">+ {t.add}</button>
          </div>
        )}
      </div>
      {panel === "add" && (
        <div className="rounded-card border-2 border-line">
          <ReminderForm t={t} ta={ta} animals={[animal]} fixedAnimal={animal.id}
            onCancel={() => setPanel("none")}
            onSaved={(r) => { setPanel("none"); setList((l) => applyChange(l ?? [], r)); }} />
        </div>
      )}
      {panel === "suggest" && (
        <SuggestedReminders lang={lang} t={ts} animal={animal} onClose={() => setPanel("none")}
          onAdded={(made) => setList((l) => made.reduce((acc, r) => applyChange(acc, r), l ?? []))} />
      )}
      {list === null ? null : list.length === 0 ? (
        panel === "none" && <p className="text-[15px] text-muted">{t.noneForAnimal}</p>
      ) : (
        <ul className="flex flex-col gap-2 [&>li]:border-2 [&>li]:border-[#efe8da]">
          {list.map((r) => (
            <ReminderItem key={r.id} r={r} lang={lang} t={t} ta={ta} animals={[animal]} appName={appName} showAnimal={false}
              onChanged={(x) => setList((l) => applyChange(l ?? [], x))}
              onRemoved={(id) => setList((l) => (l ?? []).filter((x) => x.id !== id))} />
          ))}
        </ul>
      )}
    </section>
  );
}
