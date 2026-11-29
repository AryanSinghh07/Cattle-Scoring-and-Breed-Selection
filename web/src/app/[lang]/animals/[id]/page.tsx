import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { AnimalView } from "./animal-view";

// The animal id is only known per request, so the page renders inside Suspense.
export default function AnimalPage({ params }: PageProps<"/[lang]/animals/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Animal params={params} />
    </Suspense>
  );
}

async function Animal({ params }: { params: PageProps<"/[lang]/animals/[id]">["params"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return <AnimalView lang={lang} id={id} t={dict.animals} tf={dict.feed} tr={dict.reminders} ts={dict.schedules} appName={dict.common.appName} labels={dict.analyze.labels as Record<string, string>} />;
}
