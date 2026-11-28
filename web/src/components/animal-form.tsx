"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n";
import { api, ApiError, type Animal, type AnimalInput } from "@/lib/api";
import { breedsFor, type Species } from "@/lib/breeds";

type T = Dictionary["animals"];

export const field =
  "min-h-12 w-full rounded-control border-2 border-line bg-surface px-3 text-base text-ink focus:border-forest focus:outline-none";
const labelCls = "flex flex-col gap-1.5 text-[15px] font-bold";

/** Error text for a failed API call, in the page's language. */
export function apiErrorText(e: unknown, t: T) {
  if (!(e instanceof ApiError)) return t.errorGeneric;
  if (e.status === 0 || e.status === 503) return t.errorService;
  if (e.status === 401) return t.errorSignIn;
  if (e.status === 409) return t.errorDuplicate;
  return t.errorGeneric;
}

/** Add a new animal, or edit one. Calls onSaved with the stored animal. */
export function AnimalForm({ t, lang, animal, initial, onSaved, onCancel }: {
  t: T; lang: string;
  /** The animal to edit; leave out to add a new one. */
  animal?: Animal;
  /** Starting values for a new animal. */
  initial?: { species?: Species; breed_slug?: string | null };
  onSaved: (a: Animal) => void; onCancel: () => void;
}) {
  const [v, setV] = useState<AnimalInput & { species: Species }>({
    species: animal?.species ?? initial?.species ?? "cow",
    name: animal?.name ?? "",
    tag_id: animal?.tag_id ?? "",
    breed_slug: animal?.breed_slug ?? initial?.breed_slug ?? null,
    sex: animal?.sex ?? "female",
    birth_date: animal?.birth_date ?? null,
    notes: animal?.notes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof v>) => setV((old) => ({ ...old, ...patch }));
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body: AnimalInput = {
      ...v,
      name: v.name?.trim() || null,
      tag_id: v.tag_id?.trim() || null,
      notes: v.notes?.trim() || null,
      birth_date: v.birth_date || null,
    };
    try {
      onSaved(animal ? await api.updateAnimal(animal.id, body) : await api.createAnimal(body));
    } catch (err) {
      setError(apiErrorText(err, t));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card bg-surface p-5 md:p-6">
      <h2 className="text-lg font-extrabold">{animal ? t.editTitle : t.newTitle}</h2>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[15px] font-bold">{t.species}</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {(["cow", "buffalo"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={v.species === s}
              onClick={() => set({ species: s, breed_slug: v.species === s ? v.breed_slug : null })}
              className={`min-h-12 rounded-control border-2 text-base font-bold ${v.species === s ? "border-forest bg-forest-soft text-forest-dark" : "border-line bg-surface"}`}>
              {t[s]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <label className={labelCls}>
          {t.name}
          <input className={field} value={v.name ?? ""} maxLength={80} placeholder={t.namePlaceholder} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className={labelCls}>
          {t.tagId}
          <input className={field} value={v.tag_id ?? ""} maxLength={40} onChange={(e) => set({ tag_id: e.target.value })} />
        </label>
        <label className={labelCls}>
          {t.breed}
          <select className={field} value={v.breed_slug ?? ""} onChange={(e) => set({ breed_slug: e.target.value || null })}>
            <option value="">{t.notKnown}</option>
            {breedsFor(v.species).map((b) => <option key={b.slug} value={b.slug}>{lang === "hi" ? b.hi : b.en}</option>)}
          </select>
        </label>
        <label className={labelCls}>
          {t.sex}
          <select className={field} value={v.sex} onChange={(e) => set({ sex: e.target.value as Animal["sex"] })}>
            <option value="female">{t.female}</option>
            <option value="male">{t.male}</option>
            <option value="unknown">{t.notKnown}</option>
          </select>
        </label>
        <label className={labelCls}>
          {t.birthDate}
          <input className={field} type="date" max={today} value={v.birth_date ?? ""} onChange={(e) => set({ birth_date: e.target.value || null })} />
        </label>
      </div>
      <label className={labelCls}>
        {t.notes}
        <textarea className={`${field} min-h-20 py-2`} value={v.notes ?? ""} maxLength={1000} onChange={(e) => set({ notes: e.target.value })} />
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
