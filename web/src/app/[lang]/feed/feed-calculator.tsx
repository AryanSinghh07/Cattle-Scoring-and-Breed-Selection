"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { field } from "@/components/animal-form";
import type { Dictionary } from "@/i18n";
import { api, ApiError, type Animal, type AnimalState, type FeedInfo, type FeedOffer, type RationAnimal, type RationPlan } from "@/lib/api";
import { FEED_GROUPS, loadPrices, savePlan, savePrices, type Prices } from "@/lib/feed-store";
import { useSession } from "@/lib/session";
import { feedName, PlanResult, rupees } from "./plan-result";

type T = Dictionary["feed"];
type Ta = Dictionary["animals"];
type Row = { price: string; now: string; max: string };

const DEFAULT_FAT = { cow: 4, buffalo: 7 } as const; // Kearl's reference milk (see docs/feed-sources.md)
/**
 * Read a number the way farmers type it: "450", "450 kg", "1,000", "4,5", Hindi digits "४५०".
 * Returns null when empty and NaN when it isn't a number.
 */
function toNum(raw: string | null | undefined): number | null {
  let s = (raw ?? "")
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/\s|kg|किलो|किग्रा|%|₹/gi, "");
  if (s === "") return null;
  s = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
const label = "flex flex-col gap-1.5 text-[15px] font-bold";

export function FeedCalculator({ lang, t, ta, animalParam }: { lang: string; t: T; ta: Ta; animalParam: string | null }) {
  const { session } = useSession();
  const signedIn = !!session;
  const [feeds, setFeeds] = useState<Record<string, FeedInfo> | null>(null);
  const [prices, setPrices] = useState<Prices>({});
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [animalId, setAnimalId] = useState<string>("");
  const [species, setSpecies] = useState<"cow" | "buffalo">("cow");
  const [state, setState] = useState<AnimalState>("lactating");
  const [weight, setWeight] = useState("");
  const [milk, setMilk] = useState("");
  const [fat, setFat] = useState("");
  const [lactation, setLactation] = useState("");
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ weight?: string; milk?: string }>({});
  const [result, setResult] = useState<{ plan: RationPlan; animal: RationAnimal; offers: FeedOffer[]; animalId: string | null } | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.rationFeeds().then(
      (r) => setFeeds(Object.fromEntries(r.feeds.map((f) => [f.id, f]))),
      () => setError(t.errorService),
    );
  }, [t]);

  useEffect(() => {
    if (session === undefined) return;
    loadPrices(signedIn).then(setPrices);
    if (!signedIn) return;
    api.listAnimals().then((list) => {
      setAnimals(list);
      const a = list.find((x) => x.id === animalParam);
      if (a) {
        setAnimalId(a.id);
        setSpecies(a.species);
      }
    }, () => undefined);
  }, [session, signedIn, animalParam]);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  function toggle(id: string) {
    setRows((r) => {
      const next = { ...r };
      if (next[id]) delete next[id];
      else next[id] = { price: prices[id] != null ? String(prices[id]) : "", now: "", max: "" };
      return next;
    });
  }
  const setRow = (id: string, patch: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));

  async function make(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldError({});
    // Read what is on screen: text typed before the page finished loading never reached React state.
    const form = e.currentTarget;
    const read = (name: string, fallback: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null)?.value ?? fallback;
    const wRaw = read("weight", weight), mRaw = read("milk", milk), fRaw = read("fat", fat), lRaw = read("lactation", lactation);
    setWeight(wRaw); setMilk(mRaw); setFat(fRaw); setLactation(lRaw);

    const fail = (fieldName: "weight" | "milk", message: string) => {
      setFieldError({ [fieldName]: message });
      const el = form.elements.namedItem(fieldName) as HTMLInputElement | null;
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    const w = toNum(wRaw);
    if (w == null) return fail("weight", t.needWeight);
    if (Number.isNaN(w) || w < 150 || w > 1000) return fail("weight", t.weightRange);
    const m = toNum(mRaw);
    if (state === "lactating") {
      if (m == null) return fail("milk", t.needMilk);
      if (Number.isNaN(m) || m < 0 || m > 60) return fail("milk", t.milkRange);
    }
    const fatNum = toNum(fRaw);
    const ids = Object.keys(rows);
    if (!ids.length) return setError(t.needFeed);

    const animal: RationAnimal = {
      species, state, weight_kg: w,
      milk_kg: state === "lactating" ? m ?? 0 : 0,
      fat_pct: state === "lactating" && fatNum != null && fatNum >= 2 && fatNum <= 12 ? fatNum : null,
      lactation: species === "buffalo" && state === "lactating" ? toNum(lRaw) : null,
    };
    const ok = (v: number | null) => (v == null || Number.isNaN(v) || v < 0 ? null : v);
    const offers: FeedOffer[] = ids.map((id) => ({
      id,
      price_per_kg: Math.min(ok(toNum(rows[id].price)) ?? 0, 1000),
      current_kg: ok(toNum(rows[id].now)),
      max_kg: ok(toNum(rows[id].max)),
    }));
    setBusy(true);
    try {
      const plan = await api.rationPlan(animal, offers);
      setResult({ plan, animal, offers, animalId: animalId || null });
      setSaveState("idle");
      const newPrices = Object.fromEntries(offers.filter((o) => o.price_per_kg > 0).map((o) => [o.id, o.price_per_kg]));
      setPrices((p) => ({ ...p, ...newPrices }));
      savePrices(newPrices, signedIn).catch(() => undefined);
    } catch (err) {
      setError(err instanceof ApiError && (err.status === 0 || err.status === 503) ? t.errorService : t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!result) return;
    setSaveState("saving");
    try {
      await savePlan(result.animalId, result.animal, result.offers, result.plan);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  async function share() {
    if (!result || !feeds) return;
    const a = result.animal;
    const lines = [
      `${t.shareHeading}: ${t.shareFor.replace("{species}", t[a.species]).replace("{weight}", String(a.weight_kg))}`,
      ...result.plan.plan.items.map((it) => `• ${feedName(it.id, feeds, lang)}: ${it.kg_as_fed} ${t.kgDay}`),
      `${t.total}: ${rupees(result.plan.plan.supplied.cost, lang)} ${t.perDay}`,
      t.disclaimer,
    ];
    const text = lines.join("\n");
    try {
      if (navigator.share) await navigator.share({ title: t.shareHeading, text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the user closed the share sheet */
    }
  }

  const choice = (on: boolean) =>
    `min-h-12 rounded-control border-2 px-3 text-[15px] font-bold ${on ? "border-forest bg-forest-soft text-forest-dark" : "border-line bg-surface"}`;
  const linked = animals.find((a) => a.id === animalId);

  return (
    <div className="flex flex-col gap-6">
      <div className="print:hidden">
        <h1 className="text-2xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-muted">{t.intro}</p>
      </div>

      <form onSubmit={make} className="grid gap-6 print:hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
        <section className="flex flex-col gap-4 rounded-card bg-surface p-5 md:p-6">
          <h2 className="text-lg font-extrabold">{t.animalTitle}</h2>

          {animals.length > 0 && (
            <label className={label}>
              {t.forAnimal}
              <select className={field} value={animalId}
                onChange={(e) => {
                  setAnimalId(e.target.value);
                  const a = animals.find((x) => x.id === e.target.value);
                  if (a) setSpecies(a.species);
                }}>
                <option value="">{t.noAnimal}</option>
                {animals.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name || (a.tag_id ? ta.tag.replace("{tag}", a.tag_id) : ta.unnamed)} · {ta[a.species]}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-2 gap-2.5" role="group" aria-label={ta.species}>
            {(["cow", "buffalo"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={species === s} disabled={!!linked}
                onClick={() => setSpecies(s)} className={`${choice(species === s)} disabled:opacity-70`}>{t[s]}</button>
            ))}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-[15px] font-bold">{t.state}</legend>
            {([["lactating", t.lactating], ["pregnant_dry", t.pregnantDry], ["dry", t.dry]] as const).map(([v, text]) => (
              <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control border-2 px-3 ${state === v ? "border-forest bg-forest-soft" : "border-line"}`}>
                <input type="radio" name="state" checked={state === v} onChange={() => setState(v)} className="h-5 w-5 accent-forest" />
                <span className="text-[15px] font-semibold">{text}</span>
              </label>
            ))}
          </fieldset>

          <label className={label}>
            {t.weight}
            <input className={`${field} ${fieldError.weight ? "border-thin" : ""}`} name="weight" inputMode="decimal" value={weight}
              aria-invalid={!!fieldError.weight} aria-describedby="weight-msg"
              onChange={(e) => { setWeight(e.target.value); setFieldError({}); }} />
            {fieldError.weight
              ? <span id="weight-msg" role="alert" className="text-[14px] font-bold text-thin">{fieldError.weight}</span>
              : <span id="weight-msg" className="text-[13px] font-normal text-muted">{t.weightHint}</span>}
          </label>

          {state === "lactating" && (
            <>
              <label className={label}>
                {t.milk}
                <input className={`${field} ${fieldError.milk ? "border-thin" : ""}`} name="milk" inputMode="decimal" value={milk}
                  aria-invalid={!!fieldError.milk}
                  onChange={(e) => { setMilk(e.target.value); setFieldError({}); }} />
                {fieldError.milk && <span role="alert" className="text-[14px] font-bold text-thin">{fieldError.milk}</span>}
              </label>
              <label className={label}>
                {t.fat}
                <input className={field} name="fat" inputMode="decimal" value={fat} onChange={(e) => setFat(e.target.value)} placeholder={String(DEFAULT_FAT[species])} />
                <span className="text-[13px] font-normal text-muted">{t.fatHint.replace("{fat}", String(DEFAULT_FAT[species]))}</span>
              </label>
              {species === "buffalo" && (
                <label className={label}>
                  {t.lactation}
                  <select className={field} name="lactation" value={lactation} onChange={(e) => setLactation(e.target.value)}>
                    <option value="">–</option>
                    {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}{n === 6 ? "+" : ""}</option>)}
                  </select>
                  <span className="text-[13px] font-normal text-muted">{t.lactationHint}</span>
                </label>
              )}
            </>
          )}
        </section>

        <section className="flex flex-col gap-4 rounded-card bg-surface p-5 md:p-6">
          <div>
            <h2 className="text-lg font-extrabold">{t.feedsTitle}</h2>
            <p className="text-[15px] text-muted">{t.feedsIntro}</p>
          </div>
          {!feeds ? (
            <p className="text-muted">{ta.loading}</p>
          ) : (
            FEED_GROUPS.map((g) => (
              <fieldset key={g.key} className="flex flex-col gap-2">
                <legend className="mb-1 text-[14px] font-bold uppercase tracking-wide text-muted">{t.groups[g.key]}</legend>
                {g.ids.filter((id) => feeds[id]).map((id) => {
                  const row = rows[id];
                  return (
                    <div key={id} className={`rounded-2xl border-2 ${row ? "border-forest bg-forest-soft/40" : "border-line"}`}>
                      <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3">
                        <input type="checkbox" checked={!!row} onChange={() => toggle(id)} className="h-5 w-5 accent-forest" />
                        <span className="text-[16px] font-semibold">{feedName(id, feeds, lang)}</span>
                      </label>
                      {row && (
                        <div className="grid grid-cols-3 gap-2 px-3 pb-3">
                          {([["price", t.price], ["now", t.nowKg], ["max", t.maxKg]] as const).map(([k, text]) => (
                            <label key={k} className="flex flex-col justify-end gap-1 text-[12px] font-semibold leading-tight text-muted">
                              <span>{text}{k !== "price" && <span className="font-normal"> · {t.optional}</span>}</span>
                              <input className={`${field} min-h-11 px-2 text-[15px]`} inputMode="decimal" value={row[k]}
                                onChange={(e) => setRow(id, { [k]: e.target.value })} aria-label={`${feedName(id, feeds, lang)}: ${text}`} />
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </fieldset>
            ))
          )}
          {error && <p role="alert" className="font-semibold text-thin">{error}</p>}
          <button type="submit" disabled={busy || !feeds}
            className="min-h-14 rounded-control bg-forest text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-60">
            {busy ? t.making : t.make}
          </button>
        </section>
      </form>

      {result && feeds && (
        <div ref={resultRef} className="flex scroll-mt-24 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold md:text-2xl">{t.resultTitle}</h2>
            <div className="flex flex-wrap gap-2 print:hidden">
              {signedIn ? (
                <button type="button" onClick={save} disabled={saveState === "saving" || saveState === "saved"}
                  className="min-h-11 rounded-control bg-forest px-5 font-bold text-white hover:bg-forest-dark disabled:opacity-70">
                  {saveState === "saved" ? `✓ ${t.saved}` : saveState === "saving" ? t.saving_ : t.save}
                </button>
              ) : (
                <Link href={`/${lang}/sign-in?next=/${lang}/feed`} className="flex min-h-11 items-center rounded-control border-2 border-line bg-surface px-4 font-bold text-ink no-underline">
                  {t.saveSignIn}
                </Link>
              )}
              <button type="button" onClick={share} className="min-h-11 rounded-control border-2 border-line bg-surface px-4 font-bold">{copied ? t.copied : t.share}</button>
              <button type="button" onClick={() => window.print()} className="min-h-11 rounded-control border-2 border-line bg-surface px-4 font-bold">{t.print}</button>
            </div>
          </div>
          {saveState === "error" && <p role="alert" className="font-semibold text-thin">{t.saveError}</p>}
          {saveState === "saved" && result.animalId && (
            <Link href={`/${lang}/animals/${result.animalId}`} className="self-start font-bold text-forest print:hidden">{ta.seeHistory} →</Link>
          )}
          <PlanResult lang={lang} t={t} result={result.plan} feeds={feeds} />
        </div>
      )}
    </div>
  );
}
