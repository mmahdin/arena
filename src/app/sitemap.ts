import type { MetadataRoute } from "next";
import { LINKS } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: LINKS.site, changeFrequency: "monthly", priority: 1 }];
}
