import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Narrow } from "@/components/narrow";
import { getDictionary, hasLocale } from "@/i18n";
import { ResetForm } from "./reset-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/reset-password">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: (await getDictionary(lang)).auth.resetTitle, robots: { index: false } };
}

/** Opened from the password-reset email; the link signs the user in for this one step (#101). */
export default async function ResetPasswordPage({ params }: PageProps<"/[lang]/reset-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).auth;
  return (
    <Narrow>
      <h1 className="text-2xl font-extrabold md:text-3xl">{t.resetTitle}</h1>
      <ResetForm lang={lang} t={t} />
    </Narrow>
  );
}
