"use client";

import { getSupabase } from "./supabase";

export const KINDS = ["feeding", "vaccination", "deworming", "breeding", "bcs_check", "custom"] as const;
export type Kind = (typeof KINDS)[number];
export const REPEATS = ["none", "daily", "weekly", "monthly", "yearly", "every_n_days"] as const;
export type Repeat = (typeof REPEATS)[number];

export type Reminder = {
  id: string;
  animal_id: string | null;
  kind: Kind;
  title: string;
  notes: string | null;
  due_at: string;
  repeat: Repeat;
  repeat_days: number | null;
  alarm_minutes: number;
  done_at: string | null;
  last_done_at: string | null;
};
export type ReminderInput = Omit<Reminder, "id" | "done_at" | "last_done_at">;

const FIELDS = "id, animal_id, kind, title, notes, due_at, repeat, repeat_days, alarm_minutes, done_at, last_done_at";

function db() {
  const sb = getSupabase();
  if (!sb) throw new Error("not configured");
  return sb;
}

/** Open reminders (not done), soonest first; optionally only one animal's. */
export async function listOpen(animalId?: string): Promise<Reminder[]> {
  let q = db().from("reminders").select(FIELDS).is("done_at", null).order("due_at").limit(500);
  if (animalId) q = q.eq("animal_id", animalId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Reminder[];
}

export async function create(r: ReminderInput): Promise<Reminder> {
  const { data, error } = await db().from("reminders").insert(r).select(FIELDS).single();
  if (error) throw error;
  return data as Reminder;
}

export async function update(id: string, r: Partial<ReminderInput>): Promise<Reminder> {
  const { data, error } = await db().from("reminders").update(r).eq("id", id).select(FIELDS).single();
  if (error) throw error;
  return data as Reminder;
}

export async function remove(id: string): Promise<void> {
  const { error } = await db().from("reminders").delete().eq("id", id);
  if (error) throw error;
}

/** Tick off: a one-off reminder is done; a repeating one moves to its next date after now. */
export async function complete(r: Reminder): Promise<Reminder> {
  const now = new Date();
  if (r.repeat === "none") return update(r.id, { done_at: now.toISOString() } as Partial<ReminderInput>);
  let next = nextDue(new Date(r.due_at), r.repeat, r.repeat_days);
  while (next <= now) next = nextDue(next, r.repeat, r.repeat_days);
  return update(r.id, { due_at: next.toISOString(), last_done_at: now.toISOString() } as Partial<ReminderInput>);
}

/** The next date of a repeating reminder (local calendar: monthly keeps the day, clamped to month end). */
export function nextDue(from: Date, repeat: Repeat, days: number | null): Date {
  const d = new Date(from);
  switch (repeat) {
    case "daily": d.setDate(d.getDate() + 1); break;
    case "weekly": d.setDate(d.getDate() + 7); break;
    case "every_n_days": d.setDate(d.getDate() + (days ?? 1)); break;
    case "monthly":
    case "yearly": {
      const day = from.getDate();
      d.setDate(1);
      if (repeat === "monthly") d.setMonth(d.getMonth() + 1);
      else d.setFullYear(d.getFullYear() + 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));
      break;
    }
    default: break;
  }
  return d;
}

// ---------------------------------------------------------------- calendar file (.ics, RFC 5545)

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Fold lines longer than 75 octets, as the standard asks. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function icsFor(r: Reminder, appName: string): string {
  const start = new Date(r.due_at);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const rrule = {
    none: null,
    daily: "FREQ=DAILY",
    weekly: "FREQ=WEEKLY",
    monthly: "FREQ=MONTHLY",
    yearly: "FREQ=YEARLY",
    every_n_days: `FREQ=DAILY;INTERVAL=${r.repeat_days ?? 1}`,
  }[r.repeat];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${appName}//Reminders//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${r.id}@reminders`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    ...(rrule ? [`RRULE:${rrule}`] : []),
    `SUMMARY:${icsText(r.title)}`,
    ...(r.notes ? [`DESCRIPTION:${icsText(r.notes)}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(r.title)}`,
    `TRIGGER:-PT${r.alarm_minutes}M`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function downloadIcs(r: Reminder, appName: string) {
  const blob = new Blob([icsFor(r, appName)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${r.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 40) || "reminder"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
