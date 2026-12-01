"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { InstallApp } from "@/components/install-app";
import { PushToggle } from "@/components/push-toggle";
import type { Dictionary } from "@/i18n";
import { api, type Animal } from "@/lib/api";
import { breedName } from "@/lib/breeds";
import { disablePush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { PIN_RE, STATES, USERNAME_RE } from "@/lib/states";
import { getSupabase } from "@/lib/supabase";
import { DeleteAccount } from "./delete-account";
import { SecuritySettings } from "./security";

type T = Dictionary["auth"];
type Profile = {
  full_name: string | null; phone: string | null; language: string; role: "farmer" | "reviewer" | "admin";
  username: string | null; village: string | null; district: string | null; state: string | null; pin_code: string | null;
};
type Section = "profile" | "address";
type Status = { section: Section; state: "saving" | "saved" | "error"; message?: string } | null;

const PROFILE_FIELDS = "full_name, phone, language, role, username, village, district, state, pin_code";
const input =
  "min-h-12 w-full rounded-control border-2 border-line bg-surface px-3 text-base text-ink focus:border-forest focus:outline-none";
const label = "flex flex-col gap-1.5 text-[15px] font-bold";
const card = "flex flex-col gap-4 rounded-card bg-surface p-5";
const blank = (v: string | null) => (v && v.trim() ? v.trim() : null);

export function AccountView({ lang, t, tp, ti }: { lang: string; t: T; tp: Dictionary["push"]; ti: Dictionary["install"] }) {
  const router = useRouter();
  const { session } = useSession();
  const supabase = getSupabase();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [leaving, setLeaving] = useState(false); // deleting the account: it navigates itself

  useEffect(() => {
    if (session === null && !leaving) router.replace(`/${lang}/sign-in?next=/${lang}/account`);
    if (!session || !supabase) return;
    supabase
      .from("profiles")
      .select(PROFILE_FIELDS)
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => data && setProfile(data as Profile));
  }, [session, supabase, router, lang, leaving]);

  if (!session || !profile || !supabase) return <p className="text-muted">…</p>;

  const edit = (patch: Partial<Profile>) => { setProfile({ ...profile, ...patch }); setStatus(null); };

  async function save(section: Section, e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !session || !profile) return;
    const fail = (message: string) => setStatus({ section, state: "error", message });
    let patch: Partial<Profile>;
    if (section === "profile") {
      const username = blank(profile.username);
      if (username && !USERNAME_RE.test(username)) return fail(t.usernameInvalid);
      patch = { full_name: blank(profile.full_name), username, phone: blank(profile.phone), language: profile.language };
    } else {
      const pin = blank(profile.pin_code);
      if (pin && !PIN_RE.test(pin)) return fail(t.pinInvalid);
      patch = { village: blank(profile.village), district: blank(profile.district), state: profile.state || null, pin_code: pin };
    }
    setStatus({ section, state: "saving" });
    const { error } = await supabase.from("profiles").update(patch).eq("id", session.user.id);
    if (error) return fail(error.code === "23505" ? t.usernameTaken : t.errorGeneric);
    setStatus({ section, state: "saved" });
    if (section === "profile" && profile.language !== lang) {
      document.cookie = `lang=${profile.language}; path=/; max-age=31536000; samesite=lax`;
      router.replace(`/${profile.language}/account`);
    }
  }

  async function signOut() {
    // stop this device's notifications for this account before signing out
    await disablePush().catch(() => undefined);
    await supabase?.auth.signOut();
    router.replace(`/${lang}`);
  }

  const footer = (section: Section) => {
    const s = status?.section === section ? status : null;
    return (
      <>
        {s?.state === "error" && <p role="alert" className="font-semibold text-thin">{s.message}</p>}
        <button type="submit" disabled={s?.state === "saving"} className="min-h-12 rounded-control bg-forest text-base font-bold text-white disabled:opacity-60">
          {s?.state === "saved" ? t.saved : s?.state === "saving" ? t.working : t.save}
        </button>
      </>
    );
  };

  return (
    <>
      <section className="flex flex-col gap-1 rounded-card bg-surface p-5">
        <span className="text-sm text-muted">{t.signedInAs}</span>
        <span className="break-all text-lg font-bold">{session.user.email}</span>
        {profile.username && <span className="text-[15px] font-semibold text-muted">@{profile.username}</span>}
        <span className="mt-1 self-start rounded-full bg-forest-soft px-3 py-0.5 text-[13px] font-bold text-forest-dark">
          {t.role}: {t.roles[profile.role]}
        </span>
        {(profile.role === "reviewer" || profile.role === "admin") && (
          <Link href={`/${lang}/review`} className="mt-2 flex min-h-11 items-center self-start font-bold text-forest">
            {t.reviewLink}
          </Link>
        )}
        {profile.role === "admin" && (
          <Link href={`/${lang}/admin/tickets`} className="mt-2 flex min-h-11 items-center self-start font-bold text-forest">
            {t.adminTickets}
          </Link>
        )}
      </section>

      <FarmSummary lang={lang} t={t} />

      <form onSubmit={(e) => save("profile", e)} className={card} aria-labelledby="profile-title">
        <h2 id="profile-title" className="text-lg font-extrabold">{t.profile}</h2>
        <label className={label}>
          {t.name}
          <input className={input} value={profile.full_name ?? ""} maxLength={80} autoComplete="name"
            onChange={(e) => edit({ full_name: e.target.value })} />
        </label>
        <label className={label}>
          {t.username}
          <span className="flex items-center rounded-control border-2 border-line bg-surface focus-within:border-forest">
            <span className="pl-3 text-muted" aria-hidden>@</span>
            <input className="min-h-11 w-full rounded-control bg-transparent px-1 text-base text-ink focus:outline-none"
              value={profile.username ?? ""} maxLength={30} autoComplete="username" autoCapitalize="none" spellCheck={false}
              onChange={(e) => edit({ username: e.target.value.toLowerCase().replace(/\s/g, "_") })} />
          </span>
          <span className="text-[13px] font-normal text-muted">{t.usernameHint}</span>
        </label>
        <label className={label}>
          {t.phone}
          <input className={input} type="tel" inputMode="tel" value={profile.phone ?? ""} maxLength={20} autoComplete="tel"
            onChange={(e) => edit({ phone: e.target.value })} />
        </label>
        <label className={label}>
          {t.language}
          <select className={input} value={profile.language} onChange={(e) => edit({ language: e.target.value })}>
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </label>
        {footer("profile")}
      </form>

      <form onSubmit={(e) => save("address", e)} className={card} aria-labelledby="address-title">
        <div>
          <h2 id="address-title" className="text-lg font-extrabold">{t.address}</h2>
          <p className="text-[14px] text-muted">{t.addressHint}</p>
        </div>
        <label className={label}>
          {t.village}
          <input className={input} value={profile.village ?? ""} maxLength={80} autoComplete="address-level3"
            onChange={(e) => edit({ village: e.target.value })} />
        </label>
        <label className={label}>
          {t.district}
          <input className={input} value={profile.district ?? ""} maxLength={80} autoComplete="address-level2"
            onChange={(e) => edit({ district: e.target.value })} />
        </label>
        <label className={label}>
          {t.state}
          <select className={input} value={profile.state ?? ""} onChange={(e) => edit({ state: e.target.value || null })}>
            <option value="">{t.chooseState}</option>
            {STATES.map((s) => <option key={s.key} value={s.key}>{lang === "hi" ? s.hi : s.en}</option>)}
          </select>
        </label>
        <label className={label}>
          {t.pin}
          <input className={input} inputMode="numeric" value={profile.pin_code ?? ""} maxLength={6} autoComplete="postal-code"
            onChange={(e) => edit({ pin_code: e.target.value.replace(/\D/g, "") })} />
        </label>
        {footer("address")}
      </form>

      <SecuritySettings lang={lang} t={t} email={session.user.email ?? ""} />

      <InstallApp t={ti} />

      <PushToggle lang={lang} t={tp} />

      <button onClick={signOut} className="min-h-12 rounded-control border-2 border-line bg-surface text-base font-bold text-ink">
        {t.signOut}
      </button>

      <DeleteAccount lang={lang} t={t} email={session.user.email ?? ""} onLeaving={() => setLeaving(true)} />
    </>
  );
}

/** Animals on the farm: total, cows and buffaloes, and how many of each breed (#100). */
function FarmSummary({ lang, t }: { lang: string; t: T }) {
  const [animals, setAnimals] = useState<Animal[] | null>(null);
  useEffect(() => { api.listAnimals().then(setAnimals, () => setAnimals([])); }, []);

  const cows = animals?.filter((a) => a.species === "cow").length ?? 0;
  const buffaloes = animals?.filter((a) => a.species === "buffalo").length ?? 0;
  const breeds = new Map<string, number>();
  for (const a of animals ?? []) {
    const name = breedName(a.breed_slug, lang) ?? t.unknownBreed;
    breeds.set(name, (breeds.get(name) ?? 0) + 1);
  }
  const byBreed = [...breeds].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  const stat = (value: number | string, name: string) => (
    <div className="flex flex-col rounded-2xl bg-ground px-3 py-2.5">
      <span className="text-2xl font-extrabold text-forest-dark">{value}</span>
      <span className="text-[13px] font-semibold text-muted">{name}</span>
    </div>
  );

  return (
    <section className={card} aria-labelledby="farm-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="farm-title" className="text-lg font-extrabold">{t.farm}</h2>
        <Link href={`/${lang}/animals`} className="font-bold text-forest">{t.viewAnimals}</Link>
      </div>
      {animals === null ? (
        <p className="text-muted">…</p>
      ) : animals.length === 0 ? (
        <p className="text-[15px] text-muted">{t.farmEmpty}</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {stat(animals.length, t.farmAnimals)}
            {stat(cows, t.farmCows)}
            {stat(buffaloes, t.farmBuffaloes)}
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-[15px] font-bold">{t.byBreed}</h3>
            <ul className="flex flex-wrap gap-2">
              {byBreed.map(([name, n]) => (
                <li key={name} className="rounded-full border-2 border-line px-3 py-1 text-[14px] font-semibold">
                  {name} <span className="font-extrabold text-forest-dark">· {n}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
