import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale, locales } from "@/i18n";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = (await getDictionary(lang)).faq;
  return { title: t.title, description: t.intro };
}

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const t = d.faq;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="text-base text-muted md:text-lg">{t.intro}</p>
      </header>

      <ul className="flex flex-col gap-3">
        {t.items.map(({ q, a }, i) => (
          <li key={q}>
            <details open={i === 0} className="group rounded-card bg-surface shadow-[0_2px_10px_rgba(30,42,30,0.06)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4 text-[17px] font-extrabold leading-snug md:p-5 [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden="true" className="text-xl leading-none text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="border-t border-line p-4 text-base leading-relaxed md:p-5">{a}</p>
            </details>
          </li>
        ))}
      </ul>

      <p className="text-[15px] text-muted">
        {t.more}{" "}
        <Link href={`/${lang}/guide`} className="font-bold text-forest">{d.home.photoGuide}</Link>
        {" · "}
        <Link href={`/${lang}/health`} className="font-bold text-forest">{d.home.healthHelp}</Link>
      </p>
    </div>
  );
}
