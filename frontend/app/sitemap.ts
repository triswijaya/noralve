import type { MetadataRoute } from "next";
import { isCheckout, pages } from "@/lib/pages";
import { siteUrl } from "@/lib/site";

// SITE_URL is set when the server starts, not when it is built.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.keys(pages)
    .filter((path) => !isCheckout(path))
    .map((path) => ({ url: new URL(path, siteUrl()).href }));
}
