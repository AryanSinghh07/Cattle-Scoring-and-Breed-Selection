"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimalForm, apiErrorText, field } from "@/components/animal-form";
import type { Dictionary } from "@/i18n";
import { api, type Animal, type Breed, type RecomputeRequest, type View } from "@/lib/api";
import type { Species } from "@/lib/breeds";
import { useSession } from "@/lib/session";

type T = Dictionary["animals"];

export type SaveDraft = { body: RecomputeRequest; photos: Partial<Record<View, Blob>>; species: Species };

/** What the user settled on for the breed: their own pick wins over the model's guess. */
function breedPayload(breed: Breed | null, picked: string | null): Partial<Breed> | null {
  if (!breed) return null;
  const top = breed.top;
  if (picked === "unknown") return { breed: "unsure", confidence: breed.confidence, unsure: true, top };
  if (picked) return { breed: picked, confidence: top.find((g) => g.slug === picked)?.confidence ?? breed.confidence, unsure: false, top };
  return { breed: breed.breed, confidence: breed.confidence, unsure: breed.unsure, top };
}

const animalName = (a: Animal, t: T) => a.name || (a.tag_id ? t.tag.replace("{tag}", a.tag_id) : t.unnamed);

export function SaveCard({ lang, t, draft, breed, pickedBreed }: {
  lang: string; t: T; draft: SaveDraft; breed: Breed | null; pickedBreed: string | null;
}) {
  const { session, configured } = useSession();
  const [animals, setAnimals] = useState<Animal[] | null>(null);
  const [target, setTarget] = useState<string>("");
  const [creating, setCreating] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Animal | null>(null);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    api.listAnimals().then(
      (list) => setAnimals(list),
      (e) => { setAnimals([]); setError(apiErrorText(e, t)); },
    );
  }, [userId, t]);

  if (!configured || session === undefined) return null;

  const box = "flex flex-col gap-3 rounded-card border-2 border-forest-soft bg-surface p-5 md:col-span-2 md:p-6";

  if (!session) {
    return (
      <section className={box}>
        <h2 className="text-[17px] font-bold">{t.saveTitle}</h2>
        <p className="text-[15px] text-muted">{t.saveSignIn}</p>
        <a href={`/${lang}/sign-in?next=/${lang}/animals`} target="_blank" rel="noopener"
          className="flex min-h-12 items-center justify-center self-start rounded-control bg-forest px-6 font-bold text-white no-underline hover:bg-forest-dark">
          {t.saveSignInCta}
        </a>
        <p className="text-[14px] text-muted">{t.saveSignInNote}</p>
      </section>
    );
  }

  if (saved) {
    return (
      <section className={`${box} md:flex-row md:items-center md:justify-between`} aria-live="polite">
        <p className="text-[17px] font-bold text-forest-dark">✓ {t.savedOk.replace("{name}", animalName(saved, t))}</p>
        <Link href={`/${lang}/animals/${saved.id}`}
          className="flex min-h-12 items-center justify-center rounded-control bg-forest px-6 font-bold text-white no-underline hover:bg-forest-dark">
          {t.seeHistory}
        </Link>
      </section>
    );
  }

  async function save(animal: Animal) {
    setBusy(true);
    setError(null);
    try {
      await api.saveAnalysis({ ...draft.body, animal_id: animal.id, photo_consent: consent, breed: breedPayload(breed, pickedBreed) }, draft.photos);
      setSaved(animal);
    } catch (e) {
      setError(apiErrorText(e, t));
    } finally {
      setBusy(false);
    }
  }

  const chosen = animals?.find((a) => a.id === target);
  // A new animal starts with the breed the user confirmed (or a confident guess) and the species they chose.
  const guess = pickedBreed && pickedBreed !== "unknown" ? pickedBreed : breed && !breed.unsure && !pickedBreed ? breed.breed : null;
  const newAnimal = { species: draft.species, breed_slug: guess };

  return (
    <section className={box}>
      <h2 className="text-[17px] font-bold">{t.saveTitle}</h2>
      {creating ? (
        <AnimalForm t={t} lang={lang} initial={newAnimal}
          onCancel={() => setCreating(false)}
          onSaved={(a) => { setAnimals((list) => [a, ...(list ?? [])]); setTarget(a.id); setCreating(false); }} />
      ) : (
        <>
          <label className="flex flex-col gap-1.5 text-[15px] font-bold">
            {t.saveTo}
            <select className={field} value={target} disabled={!animals}
              onChange={(e) => (e.target.value === "new" ? setCreating(true) : setTarget(e.target.value))}>
              <option value="" disabled>{animals ? t.choose : t.loading}</option>
              {animals?.map((a) => <option key={a.id} value={a.id}>{animalName(a, t)} · {t[a.species]}</option>)}
              <option value="new">{t.newAnimal}</option>
            </select>
          </label>
          <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-relaxed">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-forest" />
            {t.consent}
          </label>
          {error && <p role="alert" className="font-semibold text-thin">{error}</p>}
          <button type="button" disabled={!chosen || busy} onClick={() => chosen && save(chosen)}
            className="min-h-14 rounded-control bg-forest px-6 text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-50 md:self-start">
            {busy ? t.saving : t.saveBtn}
          </button>
        </>
      )}
    </section>
  );
}
