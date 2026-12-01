import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Search engines may read the public pages; personal and staff pages stay out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/*/account", "/*/admin/", "/*/review", "/*/sign-in", "/*/forgot-password", "/*/reset-password", "/*/animals", "/*/analyses/", "/*/reminders", "/*/help/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
