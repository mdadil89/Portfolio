import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { mediaUrl, type Project, type SiteSettings } from "@/lib/constants.ts";
import { ShowreelPlayer } from "./showreel";

/** Text wrapped in *asterisks* is set in the italic serif accent. */
export function Accent({ text }: { text: string }) {
  return text.split(/\*(.+?)\*/g).map((part, i) =>
    i % 2 ? (
      <em key={i} className="font-serif font-normal normal-case italic tracking-normal text-amber">
        {part}
      </em>
    ) : (
      part
    ),
  );
}

export function Hero({ settings: s, projects }: { settings: SiteSettings; projects: Project[] }) {
  const minutes = Math.round(projects.reduce((t, p) => t + (p.duration ?? 0), 0) / 60);
  const categories = new Set(projects.map((p) => p.category)).size;
  const fallback = projects.find((p) => p.featured) ?? projects[0];
  const reel = s.showreel
    ? { src: mediaUrl(s.showreel)!, poster: mediaUrl(s.showreelPoster) }
    : fallback
      ? { src: mediaUrl(fallback.preview ?? fallback.video)!, poster: mediaUrl(fallback.poster) }
      : null;
  const disciplines = [...new Set([...projects.map((p) => p.category), ...s.aboutTools])];
  // two reels float behind the phone for depth
  const floats = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)]
    .filter((p) => p.poster && (p.width ?? 9) <= (p.height ?? 16))
    .slice(1, 3);

  return (
    <section className="relative isolate overflow-hidden pt-28 sm:pt-32">
      {/* the showreel itself, blurred, as moving ambient light behind everything */}
      {reel && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-20">
          <video
            src={reel.src}
            muted
            loop
            autoPlay
            playsInline
            preload="metadata"
            tabIndex={-1}
            className="ambient-video absolute inset-0 h-full w-full scale-125 object-cover opacity-[0.22] blur-[70px] saturate-150"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--color-ink)_75%)]" />
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-b from-transparent to-ink" />
        </div>
      )}
      {/* ambient light + frame guides */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 right-[-10%] h-[42rem] w-[42rem] rounded-full bg-amber/[0.09] blur-[120px]" />
        <div className="absolute top-1/3 -left-40 h-[30rem] w-[30rem] rounded-full bg-[#4b6bff]/[0.05] blur-[120px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-line-strong to-transparent" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-10 lg:pb-28">
        <div className="relative z-10">
          <p className="eyebrow flex items-center gap-3" data-reveal>
            <span className="rec-dot inline-block size-2 rounded-full bg-[#ff4d3d]" aria-hidden />
            {s.heroEyebrow}
          </p>
          <h1
            className="display mt-6 text-[clamp(3.2rem,8vw,7rem)] text-bone"
            data-reveal
            style={{ "--d": "80ms" } as React.CSSProperties}
          >
            <Accent text={s.heroHeadline} />
          </h1>
          <p
            className="mt-7 max-w-xl text-lg leading-relaxed text-muted"
            data-reveal
            style={{ "--d": "160ms" } as React.CSSProperties}
          >
            {s.heroIntro}
          </p>
          <div className="mt-9 flex flex-wrap gap-3" data-reveal style={{ "--d": "240ms" } as React.CSSProperties}>
            <Link href="/work" className="btn-primary">
              View My Work <ArrowUpRight className="size-4" />
            </Link>
            <Link href="/contact" className="btn-ghost">
              Hire Me
            </Link>
          </div>
          {projects.length > 0 && (
            <dl
              className="mt-14 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6"
              data-reveal
              style={{ "--d": "320ms" } as React.CSSProperties}
            >
              {[
                [String(projects.length).padStart(2, "0"), "Selected projects"],
                [String(categories).padStart(2, "0"), "Disciplines"],
                [`${minutes}′`, "Of finished edits"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="eyebrow !text-[10px]">{l}</dt>
                  <dd className="display mt-2 text-4xl text-bone">{n}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {reel && (
          <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[340px] lg:max-w-[360px]" data-reveal style={{ "--d": "200ms" } as React.CSSProperties}>
            {floats.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={p.id}
                src={mediaUrl(p.poster)!}
                alt=""
                aria-hidden
                className={`float-y absolute top-[14%] -z-10 hidden w-[58%] rounded-[1.4rem] border border-line-strong object-cover opacity-70 shadow-2xl shadow-black/80 sm:block ${
                  i === 0 ? "-left-[38%] lg:-left-[22%]" : "-right-[38%] lg:-right-[30%]"
                }`}
                style={{ aspectRatio: "9 / 16", "--r": i === 0 ? "-9deg" : "8deg", animationDelay: i ? "-3.5s" : "0s" } as React.CSSProperties}
              />
            ))}
            <ShowreelPlayer src={reel.src} poster={reel.poster} />
          </div>
        )}
      </div>

      {disciplines.length > 0 && (
        <div className="relative border-y border-line bg-surface/40 py-5" aria-hidden>
          <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
            <div className="marquee flex shrink-0 items-center gap-10 pr-10">
              {[...disciplines, ...disciplines].map((d, i) => (
                <span key={i} className="display flex items-center gap-10 whitespace-nowrap text-2xl text-bone/70">
                  {d}
                  <span className="size-1.5 rounded-full bg-amber/80" />
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
