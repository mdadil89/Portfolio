import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { listPublished } from "@/lib/projects.ts";
import { getSettings } from "@/lib/settings.ts";
import { Services } from "@/components/site/services";
import { CtaBand, PageHeader, ProjectLinkCard } from "@/components/site/page-parts";

export const metadata: Metadata = { title: "Services", alternates: { canonical: "/services" } };

export default function ServicesPage() {
  const s = getSettings();
  const recent = listPublished()
    .filter((p) => (p.width ?? 9) <= (p.height ?? 16))
    .slice(0, 4);

  return (
    <>
      <PageHeader
        eyebrow="Services"
        title="What I *make*"
        intro="From a single reel to a weekly series — edited, designed, scored and delivered ready to post."
      />
      <Services services={s.services} />
      {recent.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-24 sm:px-8" aria-labelledby="recent-title">
          <div className="flex items-end justify-between gap-6" data-reveal>
            <h2 id="recent-title" className="display text-[clamp(2.2rem,4.6vw,3.6rem)]">
              Recent <em className="font-serif font-normal normal-case italic text-amber">examples</em>
            </h2>
            <Link href="/work" className="btn-ghost shrink-0">
              All work <ArrowRight className="size-4" />
            </Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {recent.map((p, i) => (
              <li key={p.id} data-reveal style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
                <ProjectLinkCard project={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <CtaBand availability={s.contact.availability} />
    </>
  );
}
