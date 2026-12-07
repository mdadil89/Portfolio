import type { MetadataRoute } from "next";
import { listPublished } from "@/lib/projects.ts";
import { mediaUrl, NAV_LINKS, projectPath } from "@/lib/constants.ts";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.SITE_URL || "http://localhost:3000";
  const projects = listPublished();
  const latest = projects.map((p) => p.updatedAt).sort().at(-1);
  const lastModified = latest ? new Date(latest) : new Date();
  return [
    ...NAV_LINKS.map(([, href]) => ({
      url: `${site}${href === "/" ? "" : href}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: href === "/" ? 1 : 0.8,
    })),
    ...projects.map((p) => ({
      url: `${site}${projectPath(p)}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
      videos: p.poster
        ? [
            {
              title: p.title,
              description: p.description || p.title,
              thumbnail_loc: `${site}${mediaUrl(p.poster)}`,
              content_loc: `${site}${mediaUrl(p.video)}`,
              duration: Math.round(p.duration ?? 0),
            },
          ]
        : undefined,
    })),
  ];
}
