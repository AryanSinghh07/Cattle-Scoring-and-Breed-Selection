"use client";

import { useState } from "react";
import { field } from "@/components/animal-form";
import type { Dictionary } from "@/i18n";
import type { Animal } from "@/lib/api";
import { create, KINDS, REPEATS, update, type Kind, type Reminder, type ReminderInput, type Repeat } from "@/lib/reminders";

type T = Dictionary["reminders"];
type Ta = Dictionary["animals"];

const ALARMS = [0, 15, 60, 1440] as const;
const pad = (n: number) => String(n).padStart(2, "0");
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const label = "flex flex-col gap-1.5 text-[15px] font-bold";

export const animalLabel = (a: Animal, ta: Ta) => a.name || (a.tag_id ? ta.tag.replace("{tag}", a.tag_id) : ta.unnamed);

/**
 * Add or edit a reminder. `fixedAnimal` hides the animal choice (used on an animal's page).
 * `template` pre-fills a new reminder from a done one ("Add the next one", #96).
 */
export function ReminderForm({ t, ta, animals, reminder, template, fixedAnimal, defaultAnimal, onSaved, onCancel }: {
  t: T; ta: Ta; animals: Animal[]; reminder?: Reminder; template?: Reminder; fixedAnimal?: string; defaultAnimal?: string | null;
  onSaved: (r: Reminder) => void; onCancel: () => void;
}) {
  const start = reminder ? new Date(reminder.due_at) : (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(7, 0, 0, 0);
    return d;
  })();
  const src = reminder ?? template;
  const [kind, setKind] = useState<Kind>(src?.kind ?? "feeding");
  const [title, setTitle] = useState(src?.title ?? t.defaultTitles.feeding);
  const [titleTouched, setTitleTouched] = useState(!!src);
  const [animalId, setAnimalId] = useState(src?.animal_id ?? fixedAnimal ?? defaultAnimal ?? "");
  const [date, setDate] = useState(localDate(start));
  const [time, setTime] = useState(localTime(start));
  const [repeat, setRepeat] = useState<Repeat>(src?.repeat ?? "daily"); // a new reminder starts as daily feeding
  const [repeatTouched, setRepeatTouched] = useState(!!src);
  const [days, setDays] = useState(String(src?.repeat_days ?? 21));
  const [alarm, setAlarm] = useState<number>(src?.alarm_minutes ?? 0);
  const [notes, setNotes] = useState(src?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function chooseKind(k: Kind) {
    setKind(k);
    if (!titleTouched) setTitle(t.defaultTitles[k]);
    // until the user picks a repeat: feeding is every day, everything else once (#67)
    if (!repeatTouched) setRepeat(k === "feeding" ? "daily" : "none");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError(t.needTitle);
    const due = new Date(`${date}T${time || "00:00"}`);
    if (!date || Number.isNaN(due.getTime())) return setError(t.needDate);
    const n = Number(days);
    if (repeat === "every_n_days" && (!Number.isInteger(n) || n < 1 || n > 365)) return setError(t.needDays);
    const body: ReminderInput = {
      kind,
      title: title.trim(),
      notes: notes.trim() || null,
      animal_id: animalId || null,
      due_at: due.toISOString(),
      repeat,
      repeat_days: repeat === "every_n_days" ? n : null,
      alarm_minutes: alarm,
    };
    setBusy(true);
    try {
      onSaved(reminder ? await update(reminder.id, body) : await create(body));
    } catch {
      setError(t.errorGeneric);
      setBusy(false);
    }
  }

  const chip = (on: boolean) =>
    `min-h-11 rounded-full border-2 px-4 text-[14px] font-bold ${on ? "border-forest bg-forest-soft text-forest-dark" : "border-line bg-surface"}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card bg-surface p-5 md:p-6">
      <h2 className="text-lg font-extrabold">{reminder ? t.editTitle : t.newTitle}</h2>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[15px] font-bold">{t.type}</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => chooseKind(k)} className={chip(kind === k)}>{t.kinds[k]}</button>
          ))}
        </div>
      </fieldset>

      {kind === "breeding" && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.kinds.breeding}>
          {Object.values(t.breedingQuick).map((q) => (
            <button key={q} type="button" onClick={() => { setTitle(q); setTitleTouched(true); }} className={chip(title === q)}>{q}</button>
          ))}
        </div>
      )}

      <label className={label}>
        {t.what}
        <input className={field} value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} />
      </label>

      {!fixedAnimal && animals.length > 0 && (
        <label className={label}>
          {t.animal}
          <select className={field} value={animalId} onChange={(e) => setAnimalId(e.target.value)}>
            <option value="">{t.noAnimal}</option>
            {animals.map((a) => <option key={a.id} value={a.id}>{animalLabel(a, ta)} · {ta[a.species]}</option>)}
          </select>
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          {t.date}
          <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className={label}>
          {t.time}
          <input className={field} type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          {t.repeat}
          <select className={field} value={repeat} onChange={(e) => { setRepeat(e.target.value as Repeat); setRepeatTouched(true); }}>
            {REPEATS.map((r) => <option key={r} value={r}>{t.repeats[r]}</option>)}
          </select>
        </label>
        {repeat === "every_n_days" && (
          <label className={label}>
            {t.everyDays}
            <input className={field} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
          </label>
        )}
      </div>

      <label className={label}>
        {t.alarm}
        <select className={field} value={alarm} onChange={(e) => setAlarm(Number(e.target.value))}>
          {ALARMS.map((m) => <option key={m} value={m}>{t.alarms[String(m) as keyof T["alarms"]]}</option>)}
        </select>
      </label>

      <label className={label}>
        {t.notes}
        <textarea className={`${field} min-h-20 py-2`} value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} />
      </label>

      {error && <p role="alert" className="font-semibold text-thin">{error}</p>}
      <div className="flex gap-3">
        <button type="button" onClick={onCancel} className="min-h-12 flex-1 rounded-control border-2 border-line bg-surface font-bold">{t.cancel}</button>
        <button type="submit" disabled={busy} className="min-h-12 flex-2 rounded-control bg-forest font-bold text-white hover:bg-forest-dark disabled:opacity-60">
          {busy ? t.saving : t.save}
        </button>
      </div>
    </form>
  );
}
