import { listPublished } from "@/lib/projects.ts";
import { getSettings } from "@/lib/settings.ts";
import { CATEGORIES, mediaUrl } from "@/lib/constants.ts";
import { Hero } from "@/components/site/hero";
import { Spotlight } from "@/components/site/work";
import { Disciplines } from "@/components/site/disciplines";
import { EditBay } from "@/components/site/edit-bay";
import { AboutTeaser } from "@/components/site/about";
import { Services } from "@/components/site/services";
import { CtaBand, PosterStrip } from "@/components/site/page-parts";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const s = getSettings();
  const projects = listPublished();
  const featured = projects.filter((p) => p.featured);
  const picks = (featured.length ? featured : projects).slice(0, 6);
  const formats = CATEGORIES.map((c) => {
    const inCat = projects.filter((p) => p.category === c);
    return { category: c, count: inCat.length, poster: mediaUrl(inCat.find((p) => p.poster)?.poster) };
  }).filter((d) => d.count > 0);

  return (
    <>
      <Hero settings={s} projects={projects} />
      {picks.length > 0 && <Spotlight projects={picks} total={projects.length} />}
      <EditBay projects={projects} />
      <Disciplines items={formats} />
      <PosterStrip projects={projects} />
      <AboutTeaser settings={s} />
      <Services services={s.services} variant="home" />
      <CtaBand availability={s.contact.availability} />
    </>
  );
}
