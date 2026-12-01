"use client";

import { useEffect, useState } from "react";
import { BellIcon, CalendarIcon, CheckIcon, CowIcon, GaugeIcon, LeafIcon, PillIcon, SyringeIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import type { Animal } from "@/lib/api";
import { formatDate } from "@/lib/bcs";
import { complete, downloadIcs, listDone, listOpen, remove, undoDone, type DoneResult, type Kind, type LogEntry, type Reminder } from "@/lib/reminders";
import { animalLabel, ReminderForm } from "./reminder-form";

type T = Dictionary["reminders"];
type Ta = Dictionary["animals"];

export const KIND_STYLE: Record<Kind, { Icon: (p: { size?: number }) => React.ReactNode; tint: string }> = {
  feeding: { Icon: LeafIcon, tint: "bg-[#e3ecd9] text-[#3f6b2a]" },
  vaccination: { Icon: SyringeIcon, tint: "bg-[#e3ecf5] text-[#1e4e79]" },
  deworming: { Icon: PillIcon, tint: "bg-soil-soft text-soil" },
  breeding: { Icon: CowIcon, tint: "bg-[#f5e3ea] text-[#8a2d4f]" },
  bcs_check: { Icon: GaugeIcon, tint: "bg-forest-soft text-forest" },
  custom: { Icon: BellIcon, tint: "bg-[#ece8e1] text-[#57534e]" },
};

/** Keep the open list sorted; a one-off reminder that was ticked off leaves it. */
export function applyChange(list: Reminder[], r: Reminder): Reminder[] {
  const rest = list.filter((x) => x.id !== r.id);
  return r.done_at ? rest : [...rest, r].sort((a, b) => a.due_at.localeCompare(b.due_at));
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Overdue / today / coming up, from the open reminders. */
export function groupReminders(list: Reminder[], now = new Date()) {
  const today = startOfDay(now).getTime();
  const tomorrow = today + 24 * 3600 * 1000;
  const overdue: Reminder[] = [], dueToday: Reminder[] = [], upcoming: Reminder[] = [];
  for (const r of list) {
    const t = new Date(r.due_at).getTime();
    if (t < today) overdue.push(r);
    else if (t < tomorrow) dueToday.push(r);
    else upcoming.push(r);
  }
  return { overdue, dueToday, upcoming };
}

export function when(iso: string, lang: string, t: T) {
  const d = new Date(iso);
  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(d);
  const today = startOfDay(new Date()).getTime();
  const day = startOfDay(d).getTime();
  if (day === today) return `${t.today}, ${time}`;
  if (day === today + 86400000) return `${t.tomorrow}, ${time}`;
  return `${new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(d)}, ${time}`;
}

export function ReminderItem({ r, lang, t, ta, animals, appName, showAnimal = true, onChanged, onDone, onRemoved }: {
  r: Reminder; lang: string; t: T; ta: Ta; animals: Animal[]; appName: string; showAnimal?: boolean;
  onChanged: (r: Reminder) => void; onDone: (d: DoneResult) => void; onRemoved: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const { Icon, tint } = KIND_STYLE[r.kind];
  const animal = animals.find((a) => a.id === r.animal_id);
  const overdue = new Date(r.due_at).getTime() < startOfDay(new Date()).getTime();
  const repeatText = r.repeat === "none" ? null : r.repeat === "every_n_days"
    ? t.everyDaysLabel.replace("{n}", String(r.repeat_days)) : t.repeats[r.repeat];

  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setError(false);
    try { await fn(); } catch { setError(true); } finally { setBusy(false); }
  }

  if (editing) {
    return (
      <li>
        <ReminderForm t={t} ta={ta} animals={animals} reminder={r} onCancel={() => setEditing(false)}
          onSaved={(x) => { setEditing(false); onChanged(x); }} />
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-3 rounded-card bg-surface p-4 md:flex-row md:items-center md:p-5">
      <div className="flex flex-1 items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tint}`}><Icon size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold">{r.title}</p>
          <p className={`text-[14px] ${overdue ? "font-bold text-thin" : "text-muted"}`}>
            {when(r.due_at, lang, t)}
            {repeatText && <span className="text-muted"> · {repeatText}</span>}
            {showAnimal && animal && <span className="text-muted"> · {animalLabel(animal, ta)}</span>}
          </p>
          <p className="text-[13px] text-muted">{t.kinds[r.kind]}{r.last_done_at ? ` · ${t.lastDone.replace("{date}", formatDate(r.last_done_at, lang))}` : ""}</p>
          {r.notes && <p className="mt-1 text-[14px] leading-relaxed">{r.notes}</p>}
          {error && <p role="alert" className="mt-1 text-[14px] font-semibold text-thin">{t.errorGeneric}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 md:justify-end">
        <button type="button" disabled={busy} onClick={() => act(async () => onDone(await complete(r)))}
          className="flex min-h-11 items-center gap-1.5 rounded-control bg-forest px-4 text-[14px] font-bold text-white hover:bg-forest-dark disabled:opacity-60">
          <CheckIcon size={18} /> {t.markDone}
        </button>
        <button type="button" onClick={() => downloadIcs(r, appName)} title={t.calendar}
          className="flex min-h-11 items-center gap-1.5 rounded-control border-2 border-line bg-surface px-3 text-[14px] font-bold">
          <CalendarIcon size={18} /> <span className="md:sr-only lg:not-sr-only">{t.calendar}</span>
        </button>
        <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-control border-2 border-line bg-surface px-3 text-[14px] font-bold">{t.edit}</button>
        <button type="button" disabled={busy}
          onClick={() => window.confirm(t.deleteConfirm) && act(async () => { await remove(r.id); onRemoved(r.id); })}
          className="min-h-11 rounded-control border-2 border-line bg-surface px-3 text-[14px] font-bold text-thin">{t.delete}</button>
      </div>
    </li>
  );
}

/**
 * Open reminders, their done history and the last tick-off (for its message and
 * Undo), shared by the Reminders page and an animal's page (#96).
 */
export function useReminders(userId: string | undefined, animalId?: string) {
  const [list, setList] = useState<Reminder[] | null>(null);
  const [log, setLog] = useState<LogEntry[] | null>(null);
  const [done, setDone] = useState<DoneResult | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!userId) return;
    listOpen(animalId).then(setList, () => { setList([]); setError(true); });
    listDone(animalId).then(setLog, () => setLog([]));
  }, [userId, animalId]);

  const changed = (r: Reminder) => setList((l) => applyChange(l ?? [], r));
  return {
    list, log, done, error,
    changed,
    added: (made: Reminder[]) => setList((l) => made.reduce((acc, r) => applyChange(acc, r), l ?? [])),
    removed: (id: string) => setList((l) => (l ?? []).filter((x) => x.id !== id)),
    onDone: (d: DoneResult) => {
      changed(d.after);
      setLog((l) => [d.entry, ...(l ?? [])]);
      setDone(d);
    },
    dismiss: () => setDone(null),
    undo: async () => {
      if (!done) return;
      const r = await undoDone(done.entry.id);
      changed(r);
      setLog((l) => (l ?? []).filter((x) => x.id !== done.entry.id));
      setDone(null);
    },
  };
}

/** "Done: Feed the animals. Next: Sun, 6 Dec, 7:00 am", with Undo (and "Add the next one" for a one-off). */
export function DoneNotice({ done, lang, t, onUndo, onAddNext, onClose }: {
  done: DoneResult; lang: string; t: T; onUndo: () => Promise<void>; onAddNext: () => void; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const repeating = done.after.repeat !== "none" && !done.after.done_at;
  async function undo() {
    setBusy(true);
    setError(false);
    try { await onUndo(); } catch { setError(true); setBusy(false); }
  }
  return (
    <div role="status" className="flex flex-col gap-3 rounded-card border-2 border-forest bg-forest-soft p-4 md:flex-row md:items-center">
      <div className="flex flex-1 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest text-white"><CheckIcon size={20} /></span>
        <div className="min-w-0">
          <p className="text-[16px] font-bold text-forest-dark">{t.doneTitle.replace("{title}", done.before.title)}</p>
          <p className="text-[14px] text-ink">
            {repeating ? t.doneNext.replace("{when}", when(done.after.due_at, lang, t)) : t.doneOnce}
          </p>
          {error && <p role="alert" className="mt-1 text-[14px] font-semibold text-thin">{t.errorGeneric}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {!repeating && (
          <button type="button" onClick={onAddNext}
            className="min-h-11 rounded-control bg-forest px-4 text-[14px] font-bold text-white hover:bg-forest-dark">+ {t.addNext}</button>
        )}
        <button type="button" disabled={busy} onClick={undo}
          className="min-h-11 rounded-control border-2 border-forest bg-surface px-4 text-[14px] font-bold text-forest-dark disabled:opacity-60">{t.undo}</button>
        <button type="button" onClick={onClose} aria-label={t.close}
          className="min-h-11 min-w-11 rounded-control text-[20px] font-bold text-muted hover:text-ink">×</button>
      </div>
    </div>
  );
}

/** The latest done reminders, newest first. */
export function DoneHistory({ log, lang, t, ta, animals, showAnimal = true }: {
  log: LogEntry[]; lang: string; t: T; ta: Ta; animals: Animal[]; showAnimal?: boolean;
}) {
  const [all, setAll] = useState(false);
  if (log.length === 0) return null;
  const shown = all ? log : log.slice(0, 5);
  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const doneAt = (iso: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[15px] font-bold uppercase tracking-wide text-muted">{t.history} · {log.length}</h2>
      <ul className="flex flex-col divide-y divide-line rounded-card bg-surface">
        {shown.map((e) => {
          const { Icon } = KIND_STYLE[e.kind];
          const animal = animals.find((a) => a.id === e.animal_id);
          return (
            <li key={e.id} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-soft text-forest"><CheckIcon size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[15px] font-bold"><Icon size={16} /> {e.title}</p>
                <p className="text-[13px] text-muted">
                  {t.doneAt.replace("{when}", doneAt(e.done_at))}
                  {" · "}{t.wasDue.replace("{date}", formatDate(e.due_at, lang))}
                  {showAnimal && animal && <> · {animalLabel(animal, ta)}</>}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {log.length > 5 && !all && (
        <button type="button" onClick={() => setAll(true)} className="self-start font-bold text-forest">{t.showMore}</button>
      )}
    </section>
  );
}
