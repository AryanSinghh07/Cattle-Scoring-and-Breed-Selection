/** The public address of the website (used for the sitemap, robots.txt and canonical links). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://gopalanai.netlify.app").replace(/\/$/, "");

/** Public pages (without the language prefix) that search engines may list. */
export const PUBLIC_PAGES = ["", "/analyze", "/breeds", "/health", "/guide", "/faq", "/about", "/marker", "/feed", "/help"] as const;
