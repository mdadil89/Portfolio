import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublishedByShortId, listPublished } from "@/lib/projects.ts";
import { getSettings } from "@/lib/settings.ts";
import { formatDuration, mediaUrl, projectPath, shortIdFrom } from "@/lib/constants.ts";
import { CtaBand, JsonLd, ProjectLinkCard, videoLd } from "@/components/site/page-parts";

type Props = { params: Promise<{ slug: string }> };

async function load(params: Props["params"]) {
  const { slug } = await params;
  const short = shortIdFrom(slug);
  const project = short ? getPublishedByShortId(short) : null;
  if (!project) notFound();
  // titles can change; old links keep working and point to the current URL
  if (projectPath(project) !== `/work/${slug}`) permanentRedirect(projectPath(project));
  return project;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  const description = p.description || `${p.category} — ${formatDuration(p.duration)}`;
  const poster = mediaUrl(p.poster);
  return {
    title: p.title,
    description,
    alternates: { canonical: projectPath(p) },
    openGraph: {
      type: "video.other",
      title: p.title,
      description,
      images: poster ? [{ url: poster, width: p.width ?? undefined, height: p.height ?? undefined }] : undefined,
      videos: [{ url: mediaUrl(p.video)!, width: p.width ?? undefined, height: p.height ?? undefined, type: "video/mp4" }],
    },
    twitter: { card: "summary_large_image", title: p.title, description, images: poster ? [poster] : undefined },
  };
}

export default async function ProjectPage({ params }: Props) {
  const p = await load(params);
  const s = getSettings();
  const all = listPublished();
  const i = all.findIndex((x) => x.id === p.id);
  const prev = all.length > 1 ? all[(i - 1 + all.length) % all.length] : null;
  const next = all.length > 1 ? all[(i + 1) % all.length] : null;
  const more = [...all.filter((x) => x.id !== p.id && x.category === p.category), ...all.filter((x) => x.id !== p.id && x.category !== p.category)]
    .filter((x) => (x.width ?? 9) <= (x.height ?? 16))
    .slice(0, 4);
  const landscape = (p.width ?? 9) > (p.height ?? 16);

  const details = [
    ["Category", p.category],
    ["Format", landscape ? "Landscape · 16:9" : "Vertical · 9:16"],
    ["Duration", formatDuration(p.duration)],
    p.width && p.height ? ["Resolution", `${p.width} × ${p.height}`] : null,
  ].filter(Boolean) as [string, string][];

  const player = (
    <div
      className="relative overflow-hidden rounded-[1.6rem] border border-line bg-black shadow-[0_40px_80px_-40px_rgba(0,0,0,0.9)]"
      style={{ aspectRatio: `${p.width ?? 9} / ${p.height ?? 16}` }}
    >
      <video
        src={mediaUrl(p.video)!}
        poster={mediaUrl(p.poster) ?? undefined}
        controls
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full bg-black"
      >
        Your browser cannot play this video.
      </video>
    </div>
  );

  return (
    <article>
      <div className="mx-auto max-w-7xl px-5 pt-28 sm:px-8 sm:pt-36">
        <Link href="/work" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-bone">
          <ArrowLeft className="size-4" /> All work
        </Link>

        <div className={`mt-8 grid grid-cols-1 gap-10 ${landscape ? "" : "lg:grid-cols-[auto_1fr] lg:items-start lg:gap-16"}`}>
          <div
            className={landscape ? "" : "mx-auto w-full lg:mx-0"}
            style={landscape ? undefined : { width: "26rem", maxWidth: "min(100%, calc(80dvh * 9 / 16))" }}
            data-reveal
          >
            {player}
          </div>

          <div className={landscape ? "grid gap-10 lg:grid-cols-[1.3fr_1fr]" : "lg:sticky lg:top-32"} data-reveal style={{ "--d": "100ms" } as React.CSSProperties}>
            <div>
              <p className="eyebrow !text-amber">
                {p.category} · {formatDuration(p.duration)}
                {p.featured && " · Featured"}
              </p>
              <h1 className="display mt-4 text-[clamp(2.4rem,5vw,4.2rem)] text-bone">{p.title}</h1>
              {p.description && <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted">{p.description}</p>}
              {p.tags.length > 0 && (
                <ul className="mt-7 flex flex-wrap gap-1.5" aria-label="Techniques">
                  {p.tags.map((t) => (
                    <li key={t} className="rounded-full border border-line px-3 py-1.5 font-mono text-[11px] text-muted">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                {details.map(([k, v]) => (
                  <div key={k} className="bg-surface p-4">
                    <dt className="eyebrow !text-[10px]">{k}</dt>
                    <dd className="mt-1.5 text-sm text-bone">{v}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/contact" className="btn-primary mt-6 w-full justify-center">
                Want a video like this? <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>

        {prev && next && (
          <nav aria-label="More projects" className="mt-20 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
            <Link href={projectPath(prev)} className="group rounded-2xl border border-line p-5 transition hover:border-line-strong">
              <span className="eyebrow flex items-center gap-2 !text-[10px]">
                <ArrowLeft className="size-3.5" /> Previous
              </span>
              <span className="mt-2 block truncate font-semibold text-bone group-hover:text-amber">{prev.title}</span>
            </Link>
            <Link href={projectPath(next)} className="group rounded-2xl border border-line p-5 text-right transition hover:border-line-strong">
              <span className="eyebrow flex items-center justify-end gap-2 !text-[10px]">
                Next <ArrowRight className="size-3.5" />
              </span>
              <span className="mt-2 block truncate font-semibold text-bone group-hover:text-amber">{next.title}</span>
            </Link>
          </nav>
        )}

        {more.length > 0 && (
          <section className="mt-24" aria-labelledby="more-title">
            <h2 id="more-title" className="display text-[clamp(2.2rem,4.6vw,3.6rem)]" data-reveal>
              More <em className="font-serif font-normal normal-case italic text-amber">work</em>
            </h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {more.map((x, n) => (
                <li key={x.id} data-reveal style={{ "--d": `${n * 70}ms` } as React.CSSProperties}>
                  <ProjectLinkCard project={x} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <CtaBand availability={s.contact.availability} />
      <JsonLd data={videoLd(p)} />
    </article>
  );
}
