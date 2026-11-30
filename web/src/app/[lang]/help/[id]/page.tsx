import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { TicketView } from "./ticket-view";

// The ticket comes from the URL, so it is read inside <Suspense>.
export default function TicketPage({ params }: PageProps<"/[lang]/help/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Ticket params={params} />
    </Suspense>
  );
}

async function Ticket({ params }: Pick<PageProps<"/[lang]/help/[id]">, "params">) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  return <TicketView lang={lang} id={id} t={d.tickets} />;
}
