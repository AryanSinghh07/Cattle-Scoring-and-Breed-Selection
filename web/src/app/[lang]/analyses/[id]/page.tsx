import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { SavedAnalysis } from "./saved-analysis";

// The analysis id is only known per request, so the page renders inside Suspense.
export default function AnalysisPage({ params }: PageProps<"/[lang]/analyses/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Analysis params={params} />
    </Suspense>
  );
}

async function Analysis({ params }: { params: PageProps<"/[lang]/analyses/[id]">["params"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return <SavedAnalysis lang={lang} id={id} t={dict.animals} ta={dict.analyze} reportText={dict.tickets.reportResult} />;
}
