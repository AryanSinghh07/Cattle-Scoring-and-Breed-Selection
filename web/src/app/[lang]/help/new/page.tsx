import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { NewTicket } from "./new-ticket";

// ?category=wrong_score&analysis=<id> pre-fill the form; they're only known per request.
export default function NewTicketPage({ params, searchParams }: PageProps<"/[lang]/help/new">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <NewTicketContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function NewTicketContent({ params, searchParams }: Pick<PageProps<"/[lang]/help/new">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const d = await getDictionary(lang);
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);
  return <NewTicket lang={lang} t={d.tickets} categoryParam={one(sp.category)} analysisParam={one(sp.analysis)} />;
}
