import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { formatDuration, mediaUrl, projectPath, type Project } from "@/lib/constants.ts";
import { Accent } from "./hero";

/** Top of an inner page: eyebrow, big title (supports *accent*), intro and optional extras on the right. */
export function PageHeader({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative isolate pt-36 sm:pt-44">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-48 right-[-15%] h-[36rem] w-[36rem] rounded-full bg-amber/[0.07] blur-[120px]" />
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 pb-14 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:pb-20">
        <div className="max-w-3xl" data-reveal>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display mt-5 text-[clamp(3rem,8vw,6.5rem)] text-bone">
            <Accent text={title} />
          </h1>
          {intro && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{intro}</p>}
        </div>
        {children && (
          <div data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
            {children}
          </div>
        )}
      </div>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="h-px bg-gradient-to-r from-line-strong via-line to-transparent" />
      </div>
    </header>
  );
}

/** Closing call to action used at the bottom of pages. */
export function CtaBand({ title = "Have a video in *mind?*", text, availability }: { title?: string; text?: string; availability?: string }) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28" aria-label="Start a project">
      <div
        className="relative isolate overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-14 text-center sm:px-12 sm:py-20"
        data-reveal
      >
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(242,163,58,0.16),transparent_60%)]" />
        {availability && (
          <p className="mx-auto mb-7 inline-flex items-center gap-2.5 rounded-full border border-line bg-ink/60 px-4 py-2 text-sm">
            <span className="size-2 rounded-full bg-ok shadow-[0_0_12px] shadow-ok" aria-hidden />
            {availability}
          </p>
        )}
        <h2 className="display mx-auto max-w-3xl text-[clamp(2.6rem,6vw,5rem)] text-bone">
          <Accent text={title} />
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-muted">
          {text ?? "Tell me what you are making and where it will be posted — I will reply with ideas, timeline and next steps."}
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="btn-primary">
            Start a project <ArrowUpRight className="size-4" />
          </Link>
          <Link href="/work" className="btn-ghost">
            See the work
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Poster card that links to a project's own page. */
export function ProjectLinkCard({ project: p }: { project: Project }) {
  const landscape = (p.width ?? 9) > (p.height ?? 16);
  return (
    <Link href={projectPath(p)} className="group block" data-cursor="View">
      <div
        className="relative overflow-hidden rounded-[1.2rem] border border-line bg-surface transition duration-500 group-hover:-translate-y-1 group-hover:border-line-strong"
        style={{ aspectRatio: landscape ? "16 / 9" : "9 / 16" }}
      >
        {p.poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(p.poster)!}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] ease-out-expo group-hover:scale-[1.04]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <span className="absolute top-3 right-3 rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] text-bone/90 tabular-nums">
          {formatDuration(p.duration)}
        </span>
        <span className="glass absolute bottom-3 left-3 grid size-10 place-items-center rounded-full text-bone transition group-hover:bg-amber group-hover:text-[#140d03]">
          <Play className="size-4 translate-x-px fill-current" />
        </span>
      </div>
      <p className="mt-3 font-mono text-[10px] tracking-wider text-amber uppercase">{p.category}</p>
      <h3 className="mt-1 text-[15px] leading-snug font-semibold text-bone group-hover:text-amber">{p.title}</h3>
    </Link>
  );
}

const iso = (sec: number | null) => {
  const s = Math.round(sec ?? 0);
  return `PT${Math.floor(s / 60)}M${s % 60}S`;
};

/** schema.org VideoObject for a published project. */
export function videoLd(p: Project) {
  const site = process.env.SITE_URL || "http://localhost:3000";
  return {
    "@type": "VideoObject",
    name: p.title,
    description: p.description || p.title,
    thumbnailUrl: p.poster ? `${site}${mediaUrl(p.poster)}` : undefined,
    contentUrl: `${site}${mediaUrl(p.video)}`,
    url: `${site}${projectPath(p)}`,
    uploadDate: p.createdAt,
    duration: iso(p.duration),
    genre: p.category,
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\u003c") }}
    />
  );
}

/** Two rows of posters drifting in opposite directions (decorative), with a link to all work. */
export function PosterStrip({ projects }: { projects: Project[] }) {
  const posters = projects.filter((p) => p.poster && (p.width ?? 9) <= (p.height ?? 16));
  if (posters.length < 3) return null;
  // repeat so each half of the loop is wider than any screen
  const base = Array.from({ length: Math.ceil(12 / posters.length) }, () => posters).flat();
  const row = (list: Project[], cls: string) => (
    <div className={`flex w-max gap-4 ${cls}`}>
      {[...list, ...list].map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={mediaUrl(p.poster)!}
          alt=""
          loading="lazy"
          decoding="async"
          className="aspect-[9/16] w-32 shrink-0 rounded-2xl border border-line object-cover sm:w-44"
        />
      ))}
    </div>
  );
  return (
    <section className="pause-on-hover relative isolate overflow-hidden py-16 sm:py-24" aria-label="All projects">
      <div aria-hidden className="flex -rotate-[4deg] flex-col gap-4 opacity-80 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        {row(base, "marquee-slow")}
        {row([...base].reverse(), "marquee-reverse -ml-24")}
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(242,163,58,0.10),transparent_60%)]" />
      <div className="absolute inset-0 grid place-items-center">
        <Link
          href="/work"
          className="glass group flex items-center gap-3 rounded-full py-3 pr-3 pl-6 text-sm font-semibold shadow-2xl shadow-black/60 transition hover:border-amber/60"
        >
          Explore all {projects.length} projects
          <span className="grid size-9 place-items-center rounded-full bg-amber text-[#140d03] transition duration-500 group-hover:rotate-45">
            <ArrowUpRight className="size-4" />
          </span>
        </Link>
      </div>
    </section>
  );
}
