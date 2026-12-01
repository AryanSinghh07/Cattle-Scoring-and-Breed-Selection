import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../globals.css";
import { AccountButton } from "@/components/account-button";
import { BottomNav } from "@/components/bottom-nav";
import { DesktopNav } from "@/components/desktop-nav";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { SITE_URL } from "@/lib/site";
import { SessionProvider } from "@/lib/session";
import { DeletionGate } from "@/components/deletion-gate";
import { PwaSetup } from "@/components/install-app";

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-mukta",
  display: "swap",
});

// Only /en and /hi exist; anything else hits notFound() below.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    title: t.meta.title,
    description: t.meta.description,
    // Language alternates and the canonical address are sent per page by proxy.ts (#79).
    metadataBase: new URL(SITE_URL),
  };
}

export const viewport: Viewport = {
  themeColor: "#2f5d3a",
  width: "device-width",
  initialScale: 1,
};

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <html lang={lang} className={`${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <SessionProvider>
          <PwaSetup />
          <header className="sticky top-0 z-20 print:hidden border-b border-transparent bg-ground/90 backdrop-blur md:border-line">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
              <Link href={`/${lang}`} className="flex items-center gap-2.5 text-ink no-underline">
                <Logo size={44} className="h-11 w-11" />
                <span className="text-xl font-extrabold tracking-tight">{t.common.appName}</span>
              </Link>
              <DesktopNav lang={lang} labels={t.nav} />
              <div className="flex items-center gap-2">
                <LanguageSwitch current={lang} label={t.common.language} />
                <AccountButton lang={lang} labels={{ account: t.auth.account, signIn: t.auth.signInTitle }} />
              </div>
            </div>
          </header>

          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 pb-5 pt-1 md:px-8 md:pt-8"><DeletionGate lang={lang} t={t.auth}>{children}</DeletionGate></main>

          <SiteFooter lang={lang} t={t} />
          {/* sticky on the wrapper itself, so the bar stays on screen while scrolling (#117) */}
          <div className="sticky bottom-0 z-30 md:hidden print:hidden">
            <BottomNav lang={lang} labels={t.nav} />
          </div>
        </SessionProvider>
      </body>
    </html>
  );
}
