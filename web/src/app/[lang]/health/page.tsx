import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CameraIcon, CheckIcon, HeartIcon } from "@/components/icons";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { HANDBOOK, HELPLINE, NORMALS } from "@/lib/health";
import { HealthSearch } from "./health-search";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/health">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = (await getDictionary(lang)).health;
  return { title: t.title, description: t.intro };
}

const range = ([a, b]: readonly [number, number]) => `${a}–${b}`;

export default async function HealthPage({ params }: PageProps<"/[lang]/health">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).health;
  const questions = [t.q1, t.q2, t.q3, t.q4, t.q5, t.q6, t.q7];
  const normals = [
    t.breathing.replace("{adult}", range(NORMALS.breathsAdult)).replace("{calf}", range(NORMALS.breathsCalf)),
    t.rumen.replace("{n}", range(NORMALS.rumenPerMinute)),
    t.cud.replace("{n}", range(NORMALS.ruminationHours)),
    t.coat,
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 md:gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="max-w-3xl text-base text-muted md:text-lg">{t.intro}</p>
      </header>

      <section className="flex flex-col gap-4 rounded-card bg-forest-dark p-5 text-ground md:flex-row md:items-center md:justify-between md:p-7" aria-labelledby="emergency">
        <div className="flex flex-col gap-1.5">
          <h2 id="emergency" className="text-xl font-extrabold text-white md:text-2xl">{t.emergencyTitle}</h2>
          <p className="max-w-2xl text-[15px] text-ground/90 md:text-base">{t.emergencyText}</p>
        </div>
        <a href={`tel:${HELPLINE.number}`}
          className="flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-control bg-ground px-7 text-lg font-extrabold text-forest-dark no-underline hover:bg-white">
          <HeartIcon size={22} />
          {t.callHelpline}
        </a>
      </section>

      <HealthSearch lang={lang} t={t} />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6" aria-labelledby="daily">
          <h2 id="daily" className="text-xl font-extrabold">{t.dailyTitle}</h2>
          <p className="text-[15px] text-muted">{t.dailyText}</p>
          <ol className="flex list-decimal flex-col gap-2 pl-6 text-base leading-snug marker:font-bold marker:text-forest">
            {questions.map((q) => <li key={q}>{q}</li>)}
          </ol>
        </section>
        <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6" aria-labelledby="normal">
          <h2 id="normal" className="text-xl font-extrabold">{t.normalTitle}</h2>
          <ul className="flex flex-col gap-2.5">
            {normals.map((n) => (
              <li key={n} className="flex gap-2.5 text-base leading-snug">
                <CheckIcon size={20} className="mt-0.5 shrink-0 text-forest" />
                {n}
              </li>
            ))}
          </ul>
          <p className="rounded-control bg-soil-soft px-4 py-3 text-[15px] text-soil">{t.fever}</p>
          <Link href={`/${lang}/analyze`} className="flex min-h-11 items-center gap-2 self-start font-bold text-forest">
            <CameraIcon size={20} />
            {t.checkBcs}
          </Link>
        </section>
      </div>

      <footer className="flex flex-col gap-1 text-[13px] text-muted">
        <p>
          {t.source}{" "}
          <a href={HANDBOOK.url} target="_blank" rel="noopener noreferrer" className="font-bold text-forest">{t.sourceLink}</a>
        </p>
        <p>
          <a href={HELPLINE.source} target="_blank" rel="noopener noreferrer" className="text-muted">{t.helplineSource}</a>
        </p>
      </footer>
    </div>
  );
}
