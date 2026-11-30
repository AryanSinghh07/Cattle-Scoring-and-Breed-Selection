import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { Narrow } from "@/components/narrow";
import { getDictionary, hasLocale, locales } from "@/i18n";

/**
 * Placeholder pages for sections that later v3 issues build.
 * Each section is replaced by its own route as it is implemented.
 */
const SECTIONS = {
  help: { en: "Help & support", hi: "मदद और सहायता", issue: 35 },
} as const;

type Section = keyof typeof SECTIONS;

export function generateStaticParams() {
  return locales.flatMap((lang) => Object.keys(SECTIONS).map((section) => ({ lang, section })));
}

// The section comes from the URL, so it is read inside <Suspense> (same pattern as /feed).
export default function ComingSoonPage({ params }: PageProps<"/[lang]/[section]">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <ComingSoon params={params} />
    </Suspense>
  );
}

async function ComingSoon({ params }: Pick<PageProps<"/[lang]/[section]">, "params">) {
  const { lang, section } = await params;
  if (!hasLocale(lang) || !(section in SECTIONS)) notFound();
  const t = await getDictionary(lang);
  const s = SECTIONS[section as Section];

  return (
    <Narrow>
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 md:p-8">
      <span className="self-start rounded-full bg-soil-soft px-3 py-0.5 text-[13px] font-bold text-soil">{t.common.comingSoon}</span>
      <h1 className="text-2xl font-extrabold">{s[lang]}</h1>
      <p className="text-base text-muted">{t.common.comingSoonText}</p>
      <p className="text-base">
        {t.common.seeFaq}{" "}
        <Link href={`/${lang}/faq`} className="font-bold text-forest">{t.home.faq}</Link>
      </p>
      <Link href={`/${lang}`} className="mt-2 flex min-h-12 items-center gap-2 font-bold text-forest">
        <ArrowLeftIcon size={20} />
        {t.common.backHome}
      </Link>
    </section>
    </Narrow>
  );
}
