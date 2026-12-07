import type { Metadata } from "next";
import { listPublished } from "@/lib/projects.ts";
import { getSettings } from "@/lib/settings.ts";
import { CATEGORIES, formatDuration } from "@/lib/constants.ts";
import { Work } from "@/components/site/work";
import { CtaBand, JsonLd, PageHeader, videoLd } from "@/components/site/page-parts";

export const metadata: Metadata = {
  title: "Work",
  description: "Reels, 3D explainers, AI-generated videos, motion graphics and cinematic edits — every project playable in full.",
  alternates: { canonical: "/work" },
};

export default async function WorkPage({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  const { c } = await searchParams;
  const s = getSettings();
  const projects = listPublished();
  const total = projects.reduce((t, p) => t + (p.duration ?? 0), 0);
  // ?c=<category> (from the home page format list) preselects a filter, only if that category has work
  const initial = CATEGORIES.find((x) => x === c && projects.some((p) => p.category === x));

  return (
    <>
      <PageHeader
        eyebrow="Portfolio"
        title="Selected *work*"
        intro="Every project here is a finished edit. Tap any video to play it in full, or open its page to share it."
      >
        {projects.length > 0 && (
          <dl className="flex gap-10">
            <div>
              <dt className="eyebrow !text-[10px]">Projects</dt>
              <dd className="display mt-2 text-4xl text-bone">{String(projects.length).padStart(2, "0")}</dd>
            </div>
            <div>
              <dt className="eyebrow !text-[10px]">Total runtime</dt>
              <dd className="display mt-2 text-4xl text-bone">{formatDuration(total)}</dd>
            </div>
          </dl>
        )}
      </PageHeader>
      <Work key={initial ?? "all"} projects={projects} initialFilter={initial} />
      <CtaBand availability={s.contact.availability} />
      <JsonLd
        data={{
          "@type": "ItemList",
          name: `${s.brandName} — Portfolio`,
          itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: videoLd(p) })),
        }}
      />
    </>
  );
}
