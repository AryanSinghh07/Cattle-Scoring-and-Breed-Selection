"use client";

import { useEffect, useState } from "react";
import { ReminderForm } from "@/components/reminder-form";
import { applyChange, ReminderItem } from "@/components/reminder-list";
import type { Dictionary } from "@/i18n";
import type { Animal } from "@/lib/api";
import { listOpen, type Reminder } from "@/lib/reminders";

/** Open reminders of one animal, with an add form. */
export function AnimalReminders({ lang, t, ta, animal, appName }: {
  lang: string; t: Dictionary["reminders"]; ta: Dictionary["animals"]; animal: Animal; appName: string;
}) {
  const [list, setList] = useState<Reminder[] | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    listOpen(animal.id).then(setList, () => setList([]));
  }, [animal.id]);

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">{t.forAnimal}</h2>
        {!adding && <button type="button" onClick={() => setAdding(true)} className="font-bold text-forest">+ {t.add}</button>}
      </div>
      {adding && (
        <div className="rounded-card border-2 border-line">
          <ReminderForm t={t} ta={ta} animals={[animal]} fixedAnimal={animal.id}
            onCancel={() => setAdding(false)}
            onSaved={(r) => { setAdding(false); setList((l) => applyChange(l ?? [], r)); }} />
        </div>
      )}
      {list === null ? null : list.length === 0 ? (
        !adding && <p className="text-[15px] text-muted">{t.noneForAnimal}</p>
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
