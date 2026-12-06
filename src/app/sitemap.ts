import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/customers", "/cohorts", "/settings"].map((p) => ({ url: `${siteUrl}${p}` }))
}
