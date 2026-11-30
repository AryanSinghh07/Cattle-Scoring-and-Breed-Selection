import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { getDictionary, hasLocale, locales } from "@/i18n";

const REPO_URL = "https://github.com/AryanSinghh07/Cattle-Scoring-and-Breed-Selection";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = (await getDictionary(lang)).about;
  return { title: t.title, description: t.lead };
}

const card = "flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6";

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const t = d.about;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 md:gap-8">
      <header className="flex flex-col items-start gap-4 md:flex-row md:items-center md:gap-6">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-surface p-2 shadow-[0_8px_24px_rgba(30,42,30,0.12)]">
          <Logo size={64} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold md:text-4xl">{t.title}</h1>
          <p className="text-base text-muted md:text-lg">{t.lead}</p>
        </div>
      </header>

      <section className={card} aria-labelledby="why">
        <h2 id="why" className="text-xl font-extrabold">{t.whyTitle}</h2>
        <p className="text-base leading-relaxed">{t.whyText}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={card} aria-labelledby="what">
          <h2 id="what" className="text-xl font-extrabold">{t.whatTitle}</h2>
          <ul className="flex flex-col gap-2.5">
            {[t.what1, t.what2, t.what3, t.what4, t.what5].map((item) => (
              <li key={item} className="flex gap-2.5 text-base leading-snug">
                <CheckIcon size={20} className="mt-0.5 shrink-0 text-forest" />
                {item}
              </li>
            ))}
          </ul>
        </section>
        <section className={card} aria-labelledby="how">
          <h2 id="how" className="text-xl font-extrabold">{t.howTitle}</h2>
          <ol className="flex flex-col gap-3">
            {[t.how1, t.how2, t.how3, t.how4].map((item, i) => (
              <li key={item} className="flex gap-3 text-base leading-snug">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-[14px] font-extrabold text-white">{i + 1}</span>
                {item}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className={card} aria-labelledby="sources">
        <h2 id="sources" className="text-xl font-extrabold">{t.sourcesTitle}</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-base leading-snug">
          {[t.sources1, t.sources2, t.sources3].map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <section className={card} aria-labelledby="data">
          <h2 id="data" className="text-lg font-extrabold">{t.dataTitle}</h2>
          <p className="text-[15px] leading-relaxed">{t.dataText}</p>
        </section>
        <section className={card} aria-labelledby="beta">
          <h2 id="beta" className="text-lg font-extrabold">{t.betaTitle}</h2>
          <p className="text-[15px] leading-relaxed">{t.betaText}</p>
        </section>
        <section className={card} aria-labelledby="open">
          <h2 id="open" className="text-lg font-extrabold">{t.openTitle}</h2>
          <p className="text-[15px] leading-relaxed">{t.openText}</p>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-forest">{t.openLink}</a>
        </section>
      </div>

      <p className="text-[15px] text-muted">
        {t.madeBy}{" "}
        <Link href={`/${lang}/faq`} className="font-bold text-forest">{d.faq.title}</Link>
      </p>
    </div>
  );
}
