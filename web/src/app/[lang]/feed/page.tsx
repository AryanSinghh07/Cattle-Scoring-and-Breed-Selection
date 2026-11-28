import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { FeedCalculator } from "./feed-calculator";

// ?animal=<id> pre-selects one of the farmer's animals; it's only known per request.
export default function FeedPage({ params, searchParams }: PageProps<"/[lang]/feed">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Feed params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Feed({ params, searchParams }: Pick<PageProps<"/[lang]/feed">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const animal = (await searchParams).animal;
  const dict = await getDictionary(lang);
  return <FeedCalculator lang={lang} t={dict.feed} ta={dict.animals} animalParam={typeof animal === "string" ? animal : null} />;
}
