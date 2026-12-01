import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { BREED_GUIDE, type BreedGuide } from "@/lib/breed-guide";
import { CameraIcon } from "@/components/icons";
import { BreedPhoto, PurposeChip, fatText, milkText } from "./breed-ui";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/breeds">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = (await getDictionary(lang)).breeds;
  return { title: t.title, description: t.intro };
}

export default async function BreedsPage({ params }: PageProps<"/[lang]/breeds">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).breeds;
  const cows = BREED_GUIDE.filter((b) => b.type === "cow");
  const buffaloes = BREED_GUIDE.filter((b) => b.type === "buffalo");
  const maxMilk = Math.max(...BREED_GUIDE.map((b) => b.milk.avg));
  const name = (b: BreedGuide) => (lang === "hi" ? b.hi : b.en);

  // The first breed photo is the largest thing on screen at the start (phones): load it first, not lazily (#80).
  const grid = (list: BreedGuide[], eager = 0) => (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((b, i) => (
        <li key={b.slug}>
          <Link href={`/${lang}/breeds/${b.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-card bg-surface text-ink no-underline shadow-[0_2px_10px_rgba(30,42,30,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_26px_rgba(30,42,30,0.14)]">
            <div className="relative">
              <BreedPhoto breed={b} lang={lang} t={t} priority={i < eager} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
              {b.recognised && (
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-surface/95 px-2.5 py-1 text-[12px] font-bold text-forest-dark shadow">
                  <CameraIcon size={14} />
                  {t.recognised}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold group-hover:text-forest">{name(b)}</h3>
                <span className="text-[13px] text-muted">{lang === "hi" ? b.en : b.hi}</span>
              </div>
              <p className="line-clamp-2 text-[14px] text-muted">{b.home[lang]}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                <PurposeChip purpose={b.purpose} t={t} />
                <span className="text-[14px] font-bold">{milkText(b.milk, t, lang)}</span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="max-w-2xl text-base text-muted md:text-lg">{t.intro}</p>
        <nav className="flex flex-wrap gap-2" aria-label={t.title}>
          {[["cows", t.cows], ["buffaloes", t.buffaloes], ["compare", t.compare]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="flex min-h-11 items-center rounded-full border-2 border-line bg-surface px-4 text-[15px] font-bold text-ink no-underline hover:border-forest">{label}</a>
          ))}
        </nav>
      </header>

      <section id="cows" className="flex scroll-mt-24 flex-col gap-4">
        <h2 className="text-2xl font-extrabold">{t.cows} <span className="text-base font-semibold text-muted">({cows.length})</span></h2>
        {grid(cows, 1)}
      </section>

      <section id="buffaloes" className="flex scroll-mt-24 flex-col gap-4">
        <h2 className="text-2xl font-extrabold">{t.buffaloes} <span className="text-base font-semibold text-muted">({buffaloes.length})</span></h2>
        {grid(buffaloes)}
      </section>

      <section id="compare" className="flex scroll-mt-24 flex-col gap-3 rounded-card bg-surface p-5 md:p-8">
        <h2 className="text-2xl font-extrabold">{t.compare}</h2>
        <p className="text-[15px] text-muted">{t.compareText}</p>
        <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <table className="w-full min-w-130 border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b-2 border-line text-[13px] uppercase tracking-wide text-muted">
                <th scope="col" className="py-2 pr-3">{t.breed}</th>
                <th scope="col" className="py-2 pr-3">{t.purpose}</th>
                <th scope="col" className="w-[45%] py-2 pr-3">{t.avgMilk}</th>
                <th scope="col" className="py-2 text-right">{t.fat}</th>
              </tr>
            </thead>
            <tbody>
              {[...BREED_GUIDE].sort((a, b) => b.milk.avg - a.milk.avg).map((b) => (
                <tr key={b.slug} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2.5 pr-3 font-bold">
                    <Link href={`/${lang}/breeds/${b.slug}`} className="text-forest">{name(b)}</Link>
                    <span className="block text-[12px] font-semibold text-muted">{b.type === "cow" ? t.cow : t.buffalo}</span>
                  </th>
                  <td className="py-2.5 pr-3"><PurposeChip purpose={b.purpose} t={t} /></td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <span aria-hidden="true" className={`h-2.5 rounded-full ${b.type === "cow" ? "bg-forest" : "bg-soil"}`} style={{ width: `${(b.milk.avg / maxMilk) * 70}%` }} />
                      <span className="whitespace-nowrap font-semibold">{milkText(b.milk, t, lang)}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap py-2.5 text-right font-semibold">{b.milk.fat != null ? `${b.milk.fat}%` : fatText(b.milk, t) ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[14px] text-muted">{t.yieldNote}</p>
        <p className="text-[13px] text-muted">{t.source}</p>
      </section>
    </div>
  );
}
