import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { RoleGate } from "@/components/role-gate";
import { AdminTicket } from "./admin-ticket";

export const metadata: Metadata = { robots: { index: false } };

// The ticket comes from the URL, so it is read inside <Suspense>.
export default function AdminTicketPage({ params }: PageProps<"/[lang]/admin/tickets/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/[lang]/admin/tickets/[id]">, "params">) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  return (
    <RoleGate allow={["admin"]} lang={lang} next={`/${lang}/admin/tickets/${id}`} loading={d.tickets.loading} notAllowed={d.admin.notAllowed}>
      <AdminTicket lang={lang} id={id} t={d.admin} tt={d.tickets} />
    </RoleGate>
  );
}
