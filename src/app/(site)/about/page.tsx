import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { listPublished } from "@/lib/projects.ts";
import { getSettings } from "@/lib/settings.ts";
import { CATEGORIES } from "@/lib/constants.ts";
import { About } from "@/components/site/about";
import { CtaBand, PageHeader } from "@/components/site/page-parts";

export const metadata: Metadata = { title: "About", alternates: { canonical: "/about" } };

export default function AboutPage() {
  const s = getSettings();
  const projects = listPublished();
  // what the portfolio actually contains, straight from the published projects
  const disciplines = CATEGORIES.map((c) => ({ c, n: projects.filter((p) => p.category === c).length })).filter((d) => d.n);

  return (
    <>
      <PageHeader eyebrow="About" title={s.aboutHeading} />
      <About settings={s} projects={projects} heading={false} />
      {disciplines.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-8 sm:px-8" aria-labelledby="disciplines-title">
          <h2 id="disciplines-title" className="eyebrow" data-reveal>
            What the portfolio covers
          </h2>
          <ul className="mt-6 grid gap-px overflow-hidden rounded-[1.6rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {disciplines.map(({ c, n }, i) => (
              <li key={c} className="bg-ink" data-reveal style={{ "--d": `${(i % 3) * 60}ms` } as React.CSSProperties}>
                <Link href="/work" className="group flex items-center justify-between gap-4 p-6 transition hover:bg-surface">
                  <span>
                    <span className="block text-lg font-semibold text-bone">{c}</span>
                    <span className="mt-1 block font-mono text-[11px] text-dim">
                      {n} project{n > 1 ? "s" : ""}
                    </span>
                  </span>
                  <ArrowUpRight className="size-4 text-dim transition group-hover:text-amber" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <CtaBand availability={s.contact.availability} />
    </>
  );
}
