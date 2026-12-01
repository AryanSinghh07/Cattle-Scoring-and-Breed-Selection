import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/lib/site";

const LOCALES = ["en", "hi"];

/** Pick the language: saved choice (cookie) first, then the browser's preference. */
function pickLocale(request: NextRequest): string {
  const saved = request.cookies.get("lang")?.value;
  if (saved && LOCALES.includes(saved)) return saved;
  const accepted = request.headers.get("accept-language") ?? "";
  const hindiFirst = accepted
    .split(",")
    .map((part) => part.split(";")[0].trim().toLowerCase())
    .find((code) => code.startsWith("hi") || code.startsWith("en"));
  return hindiFirst?.startsWith("hi") ? "hi" : "en";
}

/**
 * Tell search engines that /en/… and /hi/… are the same page in two
 * languages, and which address is canonical (#79). Sent as an HTTP Link
 * header, which works for every page without each page declaring it.
 */
export function languageLinks(lang: string, rest: string): string {
  return [
    `<${SITE_URL}/${lang}${rest}>; rel="canonical"`,
    ...LOCALES.map((l) => `<${SITE_URL}/${l}${rest}>; rel="alternate"; hreflang="${l}"`),
    `<${SITE_URL}/en${rest}>; rel="alternate"; hreflang="x-default"`,
  ].join(", ");
}

/** Redirect paths without a language prefix (e.g. "/" → "/hi"); add language links to the others. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lang = LOCALES.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (lang) {
    const res = NextResponse.next();
    res.headers.set("Link", languageLinks(lang, pathname.slice(lang.length + 1)));
    return res;
  }
  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, files with an extension (images, manifest, icons) and API routes.
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
