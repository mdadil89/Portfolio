"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { mediaUrl, projectPath, type Project } from "@/lib/constants.ts";

const FPS = 30;
const tc = (t: number) => {
  const s = Math.floor(t);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, Math.floor((t % 1) * FPS)].map((n) => String(n).padStart(2, "0")).join(":");
};
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const WIDE = "(min-width: 768px)";
const subscribeWide = (cb: () => void) => {
  const mq = matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * The portfolio laid out as an editing timeline. Scrolling the page moves the playhead across the
 * sequence; the program monitor shows the clip under it. Clip lengths and waveforms are the real ones.
 */
export function EditBay({ projects }: { projects: Project[] }) {
  const clips = useMemo(
    () =>
      projects
        .filter((p) => p.duration)
        .reduce<(Project & { start: number; len: number })[]>((acc, p) => {
          const prev = acc.at(-1);
          return [...acc, { ...p, start: prev ? prev.start + prev.len : 0, len: p.duration! }];
        }, []),
    [projects],
  );
  const total = clips.reduce((t, c) => t + c.len, 0);

  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const tcEl = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);
  // pixels per second of footage: zoom follows the screen size
  const pps = useSyncExternalStore(subscribeWide, () => (matchMedia(WIDE).matches ? 9 : 5), () => 9);
  const [peaks, setPeaks] = useState<Record<string, number[]>>({});

  // scroll position → playhead time
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = section.current;
      if (!el || !track.current) return;
      const r = el.getBoundingClientRect();
      const span = el.offsetHeight - innerHeight;
      const k = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
      const t = k * total;
      track.current.style.transform = `translate3d(${-t * pps}px,0,0)`;
      if (tcEl.current) tcEl.current.textContent = tc(t);
      const i = clips.findIndex((c) => t < c.start + c.len);
      setCurrent(i < 0 ? clips.length - 1 : i);
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [clips, total, pps]);

  // fetch the real waveforms once the section is close
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        for (const c of clips) {
          fetch(`/api/waveform/${c.id}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => d?.peaks && setPeaks((p) => ({ ...p, [c.id]: d.peaks })))
            .catch(() => {});
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [clips]);

  if (clips.length < 2) return null;
  const c = clips[current];
  const marks = Array.from({ length: Math.floor(total / 30) + 1 }, (_, i) => i * 30);

  return (
    <section ref={section} className="relative h-[240vh] md:h-[300vh]" aria-labelledby="bay-title">
      <div className="sticky top-0 flex h-dvh flex-col justify-center gap-5 overflow-hidden py-20 sm:gap-7">
        <div className="mx-auto flex w-full max-w-7xl items-end justify-between gap-6 px-5 sm:px-8">
          <div>
            <p className="eyebrow">Edit bay</p>
            <h2 id="bay-title" className="display mt-3 text-[clamp(2.4rem,5.4vw,4.6rem)]">
              Scrub the <em className="font-serif font-normal normal-case italic text-amber">cut</em>
            </h2>
          </div>
          <p className="hidden items-center gap-2 pb-2 font-mono text-[11px] tracking-widest text-dim uppercase sm:flex">
            Scroll to scrub <ArrowDown className="size-3.5 animate-bounce" />
          </p>
        </div>

        {/* program monitor */}
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div className="relative mx-auto h-[34dvh] max-h-[420px] min-h-56 overflow-hidden rounded-2xl border border-line bg-black sm:h-[40dvh]">
            {c.poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`bg-${c.id}`} src={mediaUrl(c.poster)!} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-2xl" />
            )}
            <div className="absolute inset-y-0 left-1/2 aspect-[9/16] -translate-x-1/2 bg-black" style={{ aspectRatio: `${c.width ?? 9} / ${c.height ?? 16}` }}>
              {c.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`p-${c.id}`} src={mediaUrl(c.poster)!} alt="" aria-hidden className="h-full w-full object-cover" />
              )}
              {c.preview && (
                <video
                  key={`v-${c.id}`}
                  src={mediaUrl(c.preview)!}
                  muted
                  loop
                  autoPlay
                  playsInline
                  aria-hidden
                  tabIndex={-1}
                  className="ambient-video absolute inset-0 h-full w-full object-cover"
                />
              )}
              {/* title-safe guides */}
              <div aria-hidden className="pointer-events-none absolute inset-[5%] border border-dashed border-white/15" />
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/70 to-transparent p-3 font-mono text-[10px] tracking-widest text-bone/80 uppercase sm:p-4">
              <span className="flex items-center gap-1.5">
                <span className="rec-dot size-1.5 rounded-full bg-[#ff4d3d]" /> Program
              </span>
              <span className="max-w-[55%] truncate text-right">
                V1 · {String(current + 1).padStart(2, "0")} {c.title}
              </span>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/80 to-transparent p-3 sm:p-4">
              <span ref={tcEl} className="font-mono text-base text-amber tabular-nums sm:text-xl" aria-hidden>
                00:00:00:00
              </span>
              <Link href={projectPath(c)} className="pointer-events-auto rounded-full border border-white/20 bg-black/50 px-3 py-1.5 text-xs text-bone backdrop-blur hover:border-amber hover:text-amber">
                Open project →
              </Link>
            </div>
          </div>
        </div>

        {/* timeline */}
        <div className="relative border-y border-line bg-surface/70 select-none">
          {/* track headers */}
          <div className="absolute inset-y-0 left-0 z-20 flex w-12 flex-col border-r border-line bg-surface font-mono text-[10px] text-dim sm:w-16">
            <span className="h-6 border-b border-line" />
            <span className="grid h-7 place-items-center border-b border-line">V2</span>
            <span className="grid h-14 place-items-center border-b border-line sm:h-16">V1</span>
            <span className="grid h-12 place-items-center">A1</span>
          </div>

          {/* playhead sits at the centre; the sequence slides under it */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-px bg-amber shadow-[0_0_12px] shadow-amber">
            <span className="absolute -top-px left-1/2 h-3 w-3 -translate-x-1/2 bg-amber [clip-path:polygon(0_0,100%_0,50%_100%)]" />
          </div>

          <div className="overflow-hidden">
            <div ref={track} className="relative will-change-transform" style={{ marginLeft: "50%", width: total * pps }}>
              {/* ruler */}
              <div
                className="relative h-6 border-b border-line"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, rgb(255 255 255 / 0.18) 0 1px, transparent 1px ${pps * 5}px)`,
                  backgroundSize: "100% 6px",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "bottom",
                }}
              >
                {marks.map((m) => (
                  <span key={m} className="absolute top-1 font-mono text-[9px] text-dim" style={{ left: m * pps + 3 }}>
                    {mmss(m)}
                  </span>
                ))}
              </div>
              {/* V2: titles track */}
              <div className="relative h-7 border-b border-line">
                {clips.map((x) => (
                  <span
                    key={x.id}
                    className="absolute top-1 bottom-1 truncate rounded-[4px] border border-[#9b7bff]/40 bg-[#9b7bff]/20 px-1.5 font-mono text-[9px] leading-[18px] text-[#cbb9ff]"
                    style={{ left: x.start * pps + 1, width: Math.min(x.len * pps - 2, 220) }}
                  >
                    {x.category}
                  </span>
                ))}
              </div>
              {/* V1: the clips */}
              <div className="relative h-14 border-b border-line sm:h-16">
                {clips.map((x, i) => (
                  <Link
                    key={x.id}
                    href={projectPath(x)}
                    aria-label={`Open ${x.title}`}
                    data-cursor="Open"
                    className={`absolute top-1 bottom-1 overflow-hidden rounded-[5px] border transition-colors ${
                      i === current ? "border-amber" : "border-white/15 hover:border-white/40"
                    }`}
                    style={{
                      left: x.start * pps + 1,
                      width: x.len * pps - 2,
                      backgroundImage: x.poster ? `url(${mediaUrl(x.poster)})` : undefined,
                      backgroundSize: "auto 100%",
                      backgroundRepeat: "repeat-x",
                    }}
                  >
                    <span className="absolute inset-x-0 top-0 truncate bg-[#2a5bd7]/85 px-1.5 text-[10px] leading-4 font-medium text-white">{x.title}</span>
                  </Link>
                ))}
              </div>
              {/* A1: real waveforms */}
              <div className="relative h-12">
                {clips.map((x) => (
                  <Wave key={x.id} peaks={peaks[x.id]} left={x.start * pps + 1} width={x.len * pps - 2} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Wave({ peaks, left, width }: { peaks?: number[]; left: number; width: number }) {
  const d = useMemo(() => {
    if (!peaks?.length) return null;
    const n = peaks.length;
    const top = peaks.map((v, i) => `${(i / (n - 1)) * 100},${50 - Math.max(2, v * 46)}`);
    const bottom = peaks.map((v, i) => `${(i / (n - 1)) * 100},${50 + Math.max(2, v * 46)}`).reverse();
    return `M${top.join("L")}L${bottom.join("L")}Z`;
  }, [peaks]);
  return (
    <div className="absolute top-1 bottom-1 overflow-hidden rounded-[5px] border border-ok/30 bg-ok/10" style={{ left, width }}>
      {d ? (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
          <path d={d} className="fill-ok/60" />
        </svg>
      ) : (
        <span className="absolute inset-x-0 top-1/2 h-px bg-ok/30" />
      )}
    </div>
  );
}
