import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { mediaUrl, type Project, type SiteSettings } from "@/lib/constants.ts";
import { Accent } from "./hero";

export function About({ settings: s, projects, heading = true }: { settings: SiteSettings; projects: Project[]; heading?: boolean }) {
  // without a profile photo, show a stack of frames from the featured work
  const frames = projects.filter((p) => p.poster).sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);

  return (
    <section id="about" className="relative" aria-labelledby={heading ? "about-title" : undefined} aria-label={heading ? undefined : "About"}>
      <div className={`mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center ${heading ? "py-24 lg:py-32" : "pt-12 pb-20 lg:pt-16 lg:pb-24"}`}>
        <div className="relative mx-auto w-full max-w-md" data-reveal>
          {s.profileImage ? (
            <div className="relative overflow-hidden rounded-[2rem] border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(s.profileImage)!} alt={`Portrait of ${s.brandName}`} className="aspect-[4/5] w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
            </div>
          ) : (
            <div className="relative h-[28rem] sm:h-[32rem]" aria-hidden>
              {frames.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={p.id}
                  src={mediaUrl(p.poster)!}
                  alt=""
                  loading="lazy"
                  className="absolute top-1/2 left-1/2 aspect-[9/16] w-[46%] rounded-2xl border border-line-strong object-cover shadow-2xl shadow-black/70"
                  style={{
                    transform: `translate(-50%, -50%) translateX(${(i - 1) * 62}%) rotate(${(i - 1) * 7}deg) scale(${i === 1 ? 1.08 : 0.94})`,
                    zIndex: i === 1 ? 2 : 1,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
          {heading && (
            <>
              <p className="eyebrow">About</p>
              <h2 id="about-title" className="display mt-4 mb-8 text-[clamp(2.6rem,5.4vw,4.6rem)]">
                <Accent text={s.aboutHeading} />
              </h2>
            </>
          )}
          <div className="space-y-5 text-[17px] leading-relaxed text-muted">
            {s.aboutBody
              .split(/\n\s*\n/)
              .filter(Boolean)
              .map((para, i) => (
                <p key={i}>{para}</p>
              ))}
          </div>
          {s.aboutTools.length > 0 && (
            <div className="mt-10">
              <p className="eyebrow !text-[10px]">Craft & toolkit</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {s.aboutTools.map((t) => (
                  <li key={t} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] text-bone/85">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Short About block for the home page, linking to the full page. */
export function AboutTeaser({ settings: s }: { settings: SiteSettings }) {
  const first = s.aboutBody.split(/\n\s*\n/).find(Boolean);
  return (
    <section className="border-y border-line bg-surface/30" aria-labelledby="about-teaser-title">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:items-end lg:py-28">
        <div data-reveal>
          <p className="eyebrow">About</p>
          <h2 id="about-teaser-title" className="display mt-4 text-[clamp(2.6rem,5.4vw,4.6rem)]">
            <Accent text={s.aboutHeading} />
          </h2>
        </div>
        <div data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
          {first && <p className="text-[17px] leading-relaxed text-muted">{first}</p>}
          <Link href="/about" className="btn-ghost mt-8">
            More about me <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
