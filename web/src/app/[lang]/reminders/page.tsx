import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, hasLocale } from "@/i18n";
import { RemindersView } from "./reminders-view";

// ?animal=<id> opens the form for one animal; it's only known per request.
export default function RemindersPage({ params, searchParams }: PageProps<"/[lang]/reminders">) {
  return (
    <Suspense fallback={<p className="text-muted">…</p>}>
      <Reminders params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Reminders({ params, searchParams }: Pick<PageProps<"/[lang]/reminders">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const animal = (await searchParams).animal;
  const dict = await getDictionary(lang);
  return (
    <RemindersView lang={lang} t={dict.reminders} ta={dict.animals} tp={dict.push} appName={dict.common.appName}
      animalParam={typeof animal === "string" ? animal : null} />
  );
}
