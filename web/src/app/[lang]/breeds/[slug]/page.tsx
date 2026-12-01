import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, CameraIcon, CheckIcon, LeafIcon } from "@/components/icons";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { BREED_GUIDE, guideFor } from "@/lib/breed-guide";
import { BreedPhoto, PurposeChip, fatText, milkText, rangeText } from "../breed-ui";

export function generateStaticParams() {
  return locales.flatMap((lang) => BREED_GUIDE.map((b) => ({ lang, slug: b.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/breeds/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const b = guideFor(slug);
  if (!hasLocale(lang) || !b) return {};
  return { title: lang === "hi" ? b.hi : b.en, description: b.home[lang] };
}

// The breed comes from the URL, so it is read inside <Suspense> (same pattern as /feed).
export default function BreedPage({ params }: PageProps<"/[lang]/breeds/[slug]">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Breed params={params} />
    </Suspense>
  );
}

async function Breed({ params }: Pick<PageProps<"/[lang]/breeds/[slug]">, "params">) {
  const { lang, slug } = await params;
  const b = guideFor(slug);
  if (!hasLocale(lang) || !b) notFound();
  const t = (await getDictionary(lang)).breeds;
  const name = lang === "hi" ? b.hi : b.en;
  const range = rangeText(b.milk, t, lang);
  const fat = fatText(b.milk, t);
  const others = BREED_GUIDE.filter((o) => o.type === b.type && o.slug !== b.slug);

  const facts: [string, string][] = [
    [t.milkPerLactation, milkText(b.milk, t, lang)],
    ...(range ? [[t.rangeLabel, range] as [string, string]] : []),
    ...(fat ? [[t.fatInMilk, fat] as [string, string]] : []),
    [t.home, b.home[lang]],
    ...(b.aka[lang].length ? [[t.aka, b.aka[lang].join(", ")] as [string, string]] : []),
  ];

  const bullets = (title: string, items: string[]) => (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6">
      <h2 className="text-xl font-extrabold">{title}</h2>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-base leading-snug">
            <CheckIcon size={20} className="mt-0.5 shrink-0 text-forest" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <article className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Link href={`/${lang}/breeds`} className="flex min-h-11 items-center gap-2 self-start font-bold text-forest">
        <ArrowLeftIcon size={20} />
        {t.allBreeds}
      </Link>

      <div className="grid gap-6 md:grid-cols-[1.15fr_1fr] md:items-start">
        <figure className="flex flex-col gap-2">
          <BreedPhoto breed={b} lang={lang} t={t} priority sizes="(min-width: 768px) 55vw, 100vw" className="rounded-3xl shadow-[0_14px_36px_rgba(30,42,30,0.16)]" />
          {b.photo && (
            <figcaption className="text-[12px] text-muted">
              <a href={b.photo.page} target="_blank" rel="noopener noreferrer" className="text-muted">
                {t.photoBy.replace("{artist}", b.photo.artist).replace("{source}", b.photo.source ?? (new URL(b.photo.page).hostname.includes("flickr") ? "Flickr" : "Wikimedia Commons"))}
              </a>
              {" · "}
              <a href={b.photo.licenseUrl} target="_blank" rel="noopener noreferrer license" className="text-muted">{b.photo.license}</a>
            </figcaption>
          )}
        </figure>

        <div className="flex flex-col gap-4">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-surface px-3 py-0.5 text-[13px] font-bold text-muted">{b.type === "cow" ? t.cow : t.buffalo}</span>
              <PurposeChip purpose={b.purpose} t={t} />
            </div>
            <h1 className="text-3xl font-extrabold md:text-5xl">{name}</h1>
            <p className="text-base text-muted">{lang === "hi" ? b.en : b.hi}</p>
          </header>

          <section className="flex flex-col rounded-card bg-surface p-5 md:p-6" aria-label={t.keyFacts}>
            <dl className="flex flex-col divide-y divide-line">
              {facts.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
                  <dt className="shrink-0 text-[14px] font-semibold text-muted sm:w-36">{k}</dt>
                  <dd className="text-base font-bold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <p className="text-[14px] text-muted">{t.yieldNote}</p>
          {b.recognised ? (
            <p className="flex items-center gap-1.5 text-[14px] font-bold text-forest-dark"><CameraIcon size={16} />{t.recognised}</p>
          ) : (
            <p className="rounded-control bg-soil-soft px-4 py-3 text-[14px] text-soil">{t.notRecognised}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {bullets(t.look, b.look[lang])}
        {bullets(t.notes, b.notes[lang])}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href={`/${lang}/analyze`} className="flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-control bg-forest px-6 text-lg font-bold text-white no-underline hover:bg-forest-dark">
          <CameraIcon size={22} />
          {t.checkAnimal}
        </Link>
        <Link href={`/${lang}/feed`} className="flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-control border-2 border-line bg-surface px-6 text-lg font-bold text-ink no-underline hover:border-forest">
          <LeafIcon size={22} />
          {t.planFeed}
        </Link>
      </div>

      <p className="text-[13px] text-muted">
        {t.source}{" "}
        <a href={b.source} target="_blank" rel="noopener noreferrer" className="font-bold text-forest">{t.sourceLink}</a>
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">{t.otherBreeds}</h2>
        <ul className="flex flex-wrap gap-2">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/${lang}/breeds/${o.slug}`} className="flex min-h-11 items-center rounded-full border-2 border-line bg-surface px-4 text-[15px] font-bold text-ink no-underline hover:border-forest">
                {lang === "hi" ? o.hi : o.en}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
