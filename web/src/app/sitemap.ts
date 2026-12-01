import type { MetadataRoute } from "next";
import { locales } from "@/i18n";
import { BREED_GUIDE } from "@/lib/breed-guide";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/site";

// Every public page in English and Hindi, each listing its other-language version.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...PUBLIC_PAGES, ...BREED_GUIDE.map((b) => `/breeds/${b.slug}`)];
  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : path === "/analyze" ? 0.9 : 0.6,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${SITE_URL}/${l}${path}`])) },
    })),
  );
}
