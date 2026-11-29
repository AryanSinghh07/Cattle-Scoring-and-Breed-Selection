"use client";

import { useState } from "react";
import { field } from "@/components/animal-form";
import type { Dictionary } from "@/i18n";
import type { Animal } from "@/lib/api";
import { create, type Reminder } from "@/lib/reminders";
import { breeding, deworming, vaccinations, type Suggestion } from "@/lib/schedules";
import { KIND_STYLE } from "./reminder-list";

type T = Dictionary["schedules"];
type Tab = "vaccination" | "deworming" | "breeding";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => (s ? new Date(`${s}T00:00`) : null);
const label = "flex flex-col gap-1.5 text-[15px] font-bold";

/** Suggested reminders for one animal, from the published schedules in lib/schedules.ts. */
export function SuggestedReminders({ lang, t, animal, onAdded, onClose }: {
  lang: string; t: T; animal: Animal; onAdded: (r: Reminder[]) => void; onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("vaccination");
  const [time, setTime] = useState("08:00");
  const [start, setStart] = useState(ymd(new Date()));
  const [rainStart, setRainStart] = useState("");
  const [rainEnd, setRainEnd] = useState("");
  const [service, setService] = useState("");
  const [off, setOff] = useState<Record<string, boolean>>({}); // keys the user unticked (or ticked, for default-off ones)
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const birth = animal.birth_date ? parse(animal.birth_date) : null;
  const startDate = parse(start) ?? new Date();

  const serviceDate = parse(service);
  const list: Suggestion[] =
    tab === "vaccination"
      ? vaccinations({ birth, female: animal.sex === "female", cattle: animal.species === "cow", start: startDate, time, t })
      : tab === "deworming"
        ? deworming({ birth, rainStart: parse(rainStart), rainEnd: parse(rainEnd), start: startDate, time, t })
        : serviceDate ? breeding({ serviceDate, species: animal.species, time, t }) : [];

  const isOn = (s: Suggestion) => (s.key in off ? off[s.key] : s.defaultOn);
  const chosen = list.filter(isOn);
  const fmt = (d: Date) => new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" }).format(d);

  async function addAll() {
    setBusy(true);
    setMessage(null);
    try {
      const made: Reminder[] = [];
      for (const s of chosen) {
        made.push(await create({
          kind: s.kind, title: s.title, notes: s.notes, animal_id: animal.id,
          due_at: s.due.toISOString(), repeat: s.repeat, repeat_days: null, alarm_minutes: 0,
        }));
      }
      onAdded(made);
      setMessage(t.added.replace("{n}", String(made.length)));
      setOff({});
    } catch {
      setMessage(t.error);
    } finally {
      setBusy(false);
    }
  }

  const tabBtn = (k: Tab) => (
    <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMessage(null); }}
      className={`min-h-11 rounded-full px-4 text-[14px] font-bold ${tab === k ? "bg-forest text-white" : "bg-[#ece4d4] text-ink"}`}>{t.tabs[k]}</button>
  );

  return (
    <div className="flex flex-col gap-4 rounded-card border-2 border-forest-soft p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-bold">{t.title}</h3>
          <p className="text-[14px] leading-relaxed text-muted">{t.intro}</p>
        </div>
        <button type="button" onClick={onClose} className="shrink-0 font-bold text-muted">{t.close}</button>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist">{(["vaccination", "deworming", "breeding"] as const).map(tabBtn)}</div>

      <div className="grid gap-3 sm:grid-cols-2">
        {tab === "breeding" ? (
          <label className={label}>
            {t.serviceDate}
            <input className={field} type="date" value={service} onChange={(e) => setService(e.target.value)} />
            <span className="text-[13px] font-normal text-muted">{t.serviceHint}</span>
          </label>
        ) : (
          <label className={label}>
            {t.startFrom}
            <input className={field} type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            {tab === "vaccination" && <span className="text-[13px] font-normal text-muted">{t.startHint}</span>}
          </label>
        )}
        <label className={label}>
          {t.time}
          <input className={field} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        {tab === "deworming" && (
          <>
            <label className={label}>
              {t.rainStart}
              <input className={field} type="date" value={rainStart} onChange={(e) => setRainStart(e.target.value)} />
            </label>
            <label className={label}>
              {t.rainEnd}
              <input className={field} type="date" value={rainEnd} onChange={(e) => setRainEnd(e.target.value)} />
            </label>
            <p className="text-[13px] text-muted sm:col-span-2">{t.rainHint}</p>
          </>
        )}
      </div>
      {!birth && tab !== "breeding" && <p className="text-[14px] text-soil">{t.needBirth}</p>}

      {list.length === 0 ? (
        <p className="text-[15px] text-muted">{t.none}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((s) => {
            const { Icon, tint } = KIND_STYLE[s.kind];
            return (
              <li key={s.key}>
                <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 ${isOn(s) ? "border-forest bg-forest-soft/40" : "border-line"}`}>
                  <input type="checkbox" checked={isOn(s)} onChange={(e) => setOff((o) => ({ ...o, [s.key]: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-forest" />
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}><Icon size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold">{s.title}</span>
                    <span className="block text-[14px] text-muted">{fmt(s.due)} · {s.repeat === "yearly" ? t.yearly : t.once}</span>
                    <span className="block text-[12px] leading-snug text-muted">{s.notes}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      {message && <p role="status" className={`font-semibold ${message === t.error ? "text-thin" : "text-forest-dark"}`}>{message === t.error ? message : `✓ ${message}`}</p>}
      <button type="button" disabled={busy || chosen.length === 0} onClick={addAll}
        className="min-h-12 rounded-control bg-forest px-5 font-bold text-white hover:bg-forest-dark disabled:opacity-50 sm:self-start">
        {busy ? t.adding : t.addSelected.replace("{n}", String(chosen.length))}
      </button>
    </div>
  );
}
