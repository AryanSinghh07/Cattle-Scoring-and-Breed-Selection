import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { RoleGate } from "@/components/role-gate";
import { AdminTickets } from "./admin-tickets";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const metadata: Metadata = { robots: { index: false } };

export default async function AdminTicketsPage({ params }: PageProps<"/[lang]/admin/tickets">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  return (
    <RoleGate allow={["admin"]} lang={lang} next={`/${lang}/admin/tickets`} loading={d.tickets.loading} notAllowed={d.admin.notAllowed}>
      <AdminTickets lang={lang} t={d.admin} tt={d.tickets} />
    </RoleGate>
  );
}
