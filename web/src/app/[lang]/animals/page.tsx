import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/i18n";
import { AnimalsList } from "./animals-list";

export default async function AnimalsPage({ params }: PageProps<"/[lang]/animals">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return <AnimalsList lang={lang} t={dict.animals} labels={dict.analyze.labels as Record<string, string>} />;
}
