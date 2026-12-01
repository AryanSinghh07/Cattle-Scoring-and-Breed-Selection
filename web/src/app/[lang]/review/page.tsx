import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RoleGate } from "@/components/role-gate";
import { getDictionary, hasLocale } from "@/i18n";
import { ReviewView } from "./review-view";

export const metadata: Metadata = { robots: { index: false } };

// ?item=<analysis id> opens one result (e.g. from a support ticket); it's only known per request.
export default function ReviewPage({ params, searchParams }: PageProps<"/[lang]/review">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/[lang]/review">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const item = (await searchParams).item;
  const d = await getDictionary(lang);
  const itemParam = typeof item === "string" ? item : null;
  return (
    <RoleGate allow={["reviewer", "admin"]} lang={lang} next={`/${lang}/review${itemParam ? `?item=${itemParam}` : ""}`}
      loading={d.review.loading} notAllowed={d.review.notAllowed}>
      <ReviewView lang={lang} t={d.review} labels={d.analyze.labels} itemParam={itemParam} />
    </RoleGate>
  );
}
