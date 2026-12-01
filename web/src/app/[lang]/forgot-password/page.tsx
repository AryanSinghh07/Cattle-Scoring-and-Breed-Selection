import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Narrow } from "@/components/narrow";
import { getDictionary, hasLocale } from "@/i18n";
import { ForgotForm } from "./forgot-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/forgot-password">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: (await getDictionary(lang)).auth.forgotTitle, robots: { index: false } };
}

/** "Forgot password?": Supabase emails a link to /reset-password (#101). */
export default async function ForgotPasswordPage({ params }: PageProps<"/[lang]/forgot-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).auth;
  return (
    <Narrow>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold md:text-3xl">{t.forgotTitle}</h1>
        <p className="text-base text-muted">{t.forgotIntro}</p>
      </div>
      <ForgotForm lang={lang} t={t} />
    </Narrow>
  );
}
