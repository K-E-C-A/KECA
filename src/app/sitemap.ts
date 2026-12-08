import type { MetadataRoute } from "next";
import { getPrograms } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "/",
    "/about",
    "/about/vision",
    "/about/organization",
    "/about/history",
    "/about/achievements",
    "/about/location",
    "/about/benefits",
    "/programs",
    "/expert",
    "/certification",
    "/certification/standards",
    "/certification/apply",
    "/certification/graduates",
    "/certification/online-exam",
    ...getPrograms().map((p) => `/programs/${p.slug}`),
  ];

  return pages.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : path.split("/").length <= 2 ? 0.8 : 0.6,
  }));
}
