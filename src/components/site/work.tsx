"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Loader2, Play, X } from "lucide-react";
import { CATEGORIES, formatDuration, mediaUrl, projectPath, type Project } from "@/lib/constants.ts";

export function Work({ projects, initialFilter }: { projects: Project[]; initialFilter?: string }) {
  const [filter, setFilter] = useState<string>(initialFilter ?? "All Projects");
  const [openId, setOpenId] = useState<string | null>(null);
  // only categories that actually have published work
  const cats = CATEGORIES.filter((c) => projects.some((p) => p.category === c));
  const shown = useMemo(
    () => (filter === "All Projects" ? projects : projects.filter((p) => p.category === filter)),
    [filter, projects],
  );

  return (
    <section id="work" className="relative mx-auto max-w-7xl px-5 pt-12 pb-10 sm:px-8 lg:pt-16" aria-label="Projects">
      {cats.length > 1 && (
        <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2" data-reveal>
          {["All Projects", ...cats].map((c) => {
            const n = c === "All Projects" ? projects.length : projects.filter((p) => p.category === c).length;
            const active = filter === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(c)}
                className={`rounded-full border px-4 py-2 text-[13px] transition ${
                  active ? "border-amber bg-amber text-[#140d03]" : "border-line text-muted hover:border-line-strong hover:text-bone"
                }`}
              >
                {c} <span className={`ml-1 font-mono text-[10px] ${active ? "opacity-70" : "text-dim"}`}>{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {projects.length === 0 ? (
        <p className="mt-16 rounded-3xl border border-dashed border-line p-12 text-center text-muted">
          New projects are being prepared. Check back soon.
        </p>
      ) : (
        <ul className={`${cats.length > 1 ? "mt-12 sm:mt-14" : ""} grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4`}>
          {shown.map((p, i) => (
            <li
              key={p.id}
              className={(p.width ?? 9) > (p.height ?? 16) ? "col-span-2" : ""}
              data-reveal
              style={{ "--d": `${(i % 4) * 70}ms` } as React.CSSProperties}
            >
              <VideoCard project={p} onOpen={() => setOpenId(p.id)} />
            </li>
          ))}
        </ul>
      )}

      <VideoModal projects={shown} openId={openId} onChange={setOpenId} />
    </section>
  );
}

function VideoCard({ project: p, onOpen }: { project: Project; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const canPreview = useRef(false);
  useEffect(() => {
    canPreview.current =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  const ratio = `${p.width ?? 9} / ${p.height ?? 16}`;

  return (
    <article className="group">
      <button
        type="button"
        onClick={onOpen}
        onMouseEnter={() => canPreview.current && setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => canPreview.current && setHover(true)}
        onBlur={() => setHover(false)}
        aria-label={`Play ${p.title} (${formatDuration(p.duration)})`}
        data-cursor="Play"
        className="relative block w-full overflow-hidden rounded-[1.4rem] border border-line bg-surface text-left shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] transition duration-500 ease-out-expo group-hover:-translate-y-1 group-hover:border-line-strong"
        style={{ aspectRatio: ratio }}
      >
        {p.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(p.poster)!}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] ease-out-expo group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-surface-2 to-ink" />
        )}
        {hover && p.preview && (
          <video
            src={mediaUrl(p.preview)!}
            muted
            loop
            autoPlay
            playsInline
            preload="none"
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/0 to-black/35" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 sm:p-3.5">
          <span className="glass hidden rounded-full px-2.5 py-1 font-mono text-[10px] tracking-wider text-bone/90 uppercase sm:inline">
            {p.category}
          </span>
          <span className="ml-auto rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] text-bone/90 tabular-nums">
            {formatDuration(p.duration)}
          </span>
        </div>
        <span className="absolute inset-0 grid place-items-center">
          <span className="glass grid size-12 scale-90 sm:size-16 place-items-center rounded-full text-bone opacity-90 transition duration-500 ease-out-expo group-hover:scale-100 group-hover:bg-amber group-hover:text-[#140d03] group-hover:opacity-100">
            <Play className="size-5 translate-x-0.5 fill-current sm:size-6" />
          </span>
        </span>
        {p.featured && (
          <span className="absolute bottom-3.5 left-3.5 flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-amber uppercase">
            <span className="size-1.5 rounded-full bg-amber" /> Featured
          </span>
        )}
      </button>
      <div className="mt-4 px-0.5 sm:mt-5 sm:px-1">
        <p className="mb-1.5 font-mono text-[9px] tracking-wider text-amber uppercase sm:hidden">{p.category}</p>
        <h3 className="text-[15px] leading-snug font-semibold text-bone sm:text-[17px]">{p.title}</h3>
        {p.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{p.description}</p>}
        {p.tags.length > 0 && (
          <ul className="mt-3 hidden flex-wrap gap-1.5 sm:flex" aria-label="Techniques">
            {p.tags.slice(0, 4).map((t) => (
              <li key={t} className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] text-dim">
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function VideoModal({
  projects,
  openId,
  onChange,
}: {
  projects: Project[];
  openId: string | null;
  onChange: (id: string | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // load state is tied to the video it belongs to, so switching videos starts at "loading"
  const [load, setLoad] = useState<{ id: string | null; s: "loading" | "ready" | "error" }>({ id: null, s: "loading" });
  const state = load.id === openId ? load.s : "loading";
  const setState = (s: "loading" | "ready" | "error") => setLoad({ id: openId, s });
  const idx = projects.findIndex((p) => p.id === openId);
  const p = idx >= 0 ? projects[idx] : null;
  const go = (d: number) => projects.length > 1 && onChange(projects[(idx + d + projects.length) % projects.length].id);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (p && !el.open) {
      el.showModal();
      // showModal focuses the first focusable (the video); start on Close so arrow keys switch projects
      el.querySelector<HTMLButtonElement>("[data-initial-focus]")?.focus();
    }
    if (!p && el.open) el.close();
  }, [p]);

  return (
    <dialog
      ref={dialog}
      onClose={() => onChange(null)}
      onClick={(e) => e.target === dialog.current && onChange(null)}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLVideoElement && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return; // seeking
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      aria-label={p ? p.title : "Video player"}
      className="m-auto max-h-none max-w-none bg-transparent p-0 text-bone backdrop:bg-black/80"
    >
      {p && (
        <div
          onClick={(e) => e.target === e.currentTarget && onChange(null)}
          className="flex max-h-[100dvh] w-[100vw] flex-col items-center gap-5 overflow-y-auto p-4 sm:p-8 lg:w-auto lg:flex-row lg:items-center lg:gap-10">
          <div
            className="relative shrink-0 overflow-hidden rounded-2xl border border-line bg-black shadow-2xl"
            style={{
              aspectRatio: `${p.width ?? 9} / ${p.height ?? 16}`,
              height: (p.width ?? 9) > (p.height ?? 16) ? "auto" : "min(86dvh, 150vw)",
              width: (p.width ?? 9) > (p.height ?? 16) ? "min(92vw, 1100px)" : "auto",
            }}
          >
            <video
              key={p.id}
              src={mediaUrl(p.video)!}
              poster={mediaUrl(p.poster) ?? undefined}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onWaiting={() => setState("loading")}
              onCanPlay={() => setState("ready")}
              onPlaying={() => setState("ready")}
              onError={() => setState("error")}
              className="h-full w-full bg-black"
            >
              Your browser cannot play this video.
            </video>
            {state === "loading" && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <Loader2 className="size-9 animate-spin text-bone/80" aria-label="Loading video" />
              </div>
            )}
            {state === "error" && (
              <div className="absolute inset-0 grid place-items-center bg-black/80 p-6 text-center text-sm text-muted">
                This video could not be loaded. Please try again later.
              </div>
            )}
          </div>
          <div className="w-full max-w-md lg:w-80">
            <p className="eyebrow !text-amber">
              {p.category} · {formatDuration(p.duration)}
            </p>
            <h2 className="mt-3 text-2xl leading-tight font-semibold">{p.title}</h2>
            {p.description && <p className="mt-4 text-sm leading-relaxed text-muted">{p.description}</p>}
            {p.tags.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <li key={t} className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] text-muted">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={projectPath(p)}
              className="mt-6 inline-flex items-center gap-1.5 text-sm text-amber underline-offset-4 hover:underline"
            >
              Open project page <ArrowUpRight className="size-3.5" />
            </Link>
            <div className="mt-8 flex items-center gap-2">
              {projects.length > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} className="btn-ghost !p-3" aria-label="Previous project">
                    <ChevronLeft className="size-4" />
                  </button>
                  <button type="button" onClick={() => go(1)} className="btn-ghost !p-3" aria-label="Next project">
                    <ChevronRight className="size-4" />
                  </button>
                  <span className="ml-2 font-mono text-xs text-dim">
                    {idx + 1} / {projects.length}
                  </span>
                </>
              )}
              <button type="button" onClick={() => onChange(null)} className="btn-ghost ml-auto !p-3" aria-label="Close video" data-initial-focus>
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

const SPOT_MS = 6500;
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Home spotlight: featured projects play one after another like stories.
 * Pauses on hover/focus and while the full video is open; no auto-advance with reduced motion.
 */
export function Spotlight({ projects, total }: { projects: Project[]; total: number }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  // reduced motion (and the server render): no autoplay, no auto-advance
  const still = useSyncExternalStore(subscribeMotion, () => matchMedia(REDUCE).matches, () => true);
  const paused = hold || still || openId !== null || projects.length < 2;
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setI((n) => (n + 1) % projects.length), SPOT_MS);
    return () => clearTimeout(t);
  }, [i, paused, projects.length]);

  const p = projects[i];
  if (!p) return null;
  const landscape = (p.width ?? 9) > (p.height ?? 16);

  return (
    <section id="work" className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32" aria-labelledby="work-title">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div data-reveal>
          <p className="eyebrow">Featured work</p>
          <h2 id="work-title" className="display mt-4 text-[clamp(2.8rem,6vw,5.2rem)]">
            Selected <em className="font-serif font-normal normal-case italic text-amber">work</em>
          </h2>
        </div>
        <Link href="/work" className="btn-ghost self-start sm:self-auto" data-reveal>
          View all work <span className="font-mono text-[11px] text-dim">{total}</span> <ArrowRight className="size-4" />
        </Link>
      </div>

      <div
        className="relative isolate mt-12 overflow-hidden rounded-[2rem] border border-line bg-surface/50 p-4 sm:mt-14 sm:p-6 lg:p-10"
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        onFocus={() => setHold(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
        data-reveal
      >
        {/* the current poster, blurred, tints the whole panel */}
        {p.poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`bg-${p.id}`}
            src={mediaUrl(p.poster)!}
            alt=""
            aria-hidden
            className="fade-up absolute inset-0 -z-10 h-full w-full scale-125 object-cover opacity-30 blur-[80px] saturate-150"
          />
        )}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/70 via-ink/40 to-ink/80" />

        <div className={`grid items-center gap-8 lg:gap-14 ${landscape ? "lg:grid-cols-[1.4fr_1fr]" : "lg:grid-cols-[minmax(0,400px)_1fr]"}`}>
          {/* player card */}
          <div className={landscape ? "" : "mx-auto w-full max-w-[400px]"}>
            <div
              className="relative overflow-hidden rounded-[1.5rem] border border-line-strong bg-black shadow-[0_40px_100px_-30px_rgba(0,0,0,0.95)]"
              style={{ aspectRatio: `${p.width ?? 9} / ${p.height ?? 16}` }}
            >
              {p.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`p-${p.id}`} src={mediaUrl(p.poster)!} alt="" className="fade-up absolute inset-0 h-full w-full object-cover" />
              )}
              {!still && p.preview && (
                <video
                  key={`v-${p.id}`}
                  src={mediaUrl(p.preview)!}
                  muted
                  loop
                  autoPlay
                  playsInline
                  aria-hidden
                  tabIndex={-1}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/50" />
              {projects.length > 1 && (
                <div className="absolute inset-x-3 top-3 flex gap-1.5" data-paused={paused} aria-hidden>
                  {projects.map((x, n) => (
                    <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                      {n < i && <span className="block h-full w-full bg-white" />}
                      {n === i && (
                        <span
                          key={`${p.id}-${still}`}
                          className={`block h-full w-full bg-white ${still ? "" : "story-fill"}`}
                          style={{ "--dur": `${SPOT_MS}ms` } as React.CSSProperties}
                        />
                      )}
                    </span>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                data-cursor="Play"
                className="group absolute inset-0 grid place-items-center"
                aria-label={`Play ${p.title} (${formatDuration(p.duration)})`}
              >
                <span className="glass grid size-16 place-items-center rounded-full text-bone transition duration-500 ease-out-expo group-hover:scale-110 group-hover:bg-amber group-hover:text-[#140d03]">
                  <Play className="size-6 translate-x-0.5 fill-current" />
                </span>
              </button>
              <span className="absolute right-3 bottom-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[11px] text-bone/90 tabular-nums">
                {formatDuration(p.duration)}
              </span>
            </div>
          </div>

          {/* details */}
          <div className="min-w-0">
            <div key={p.id} className="fade-up" aria-live="polite">
              <p className="flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-amber uppercase">
                <span className="text-bone">{String(i + 1).padStart(2, "0")}</span>
                <span className="h-px w-8 bg-line-strong" />
                <span className="text-dim">{String(projects.length).padStart(2, "0")}</span>
                <span className="ml-2">{p.category}</span>
              </p>
              <h3 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.8rem)] text-bone">{p.title}</h3>
              {p.description && <p className="mt-5 line-clamp-4 max-w-xl text-[16px] leading-relaxed text-muted">{p.description}</p>}
              {p.tags.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Techniques">
                  {p.tags.slice(0, 5).map((t) => (
                    <li key={t} className="rounded-full border border-line-strong bg-ink/40 px-3 py-1 font-mono text-[10px] text-bone/75">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => setOpenId(p.id)} className="btn-primary">
                  <Play className="size-4 fill-current" /> Watch full video
                </button>
                <Link href={projectPath(p)} className="btn-ghost">
                  Project page <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>

            {projects.length > 1 && (
              <div className="mt-10 border-t border-line pt-6">
                <p className="eyebrow !text-[10px]">Up next</p>
                <ul className="mt-4 flex gap-3 overflow-x-auto pb-1" aria-label="Featured projects">
                  {projects.map((x, n) => (
                    <li key={x.id} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => setI(n)}
                        aria-pressed={n === i}
                        aria-label={`Show ${x.title}`}
                        className={`relative block h-24 w-[54px] overflow-hidden rounded-xl border transition duration-300 sm:h-28 sm:w-[63px] ${
                          n === i ? "border-amber ring-2 ring-amber/40" : "border-line opacity-55 hover:opacity-100"
                        }`}
                      >
                        {x.poster && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl(x.poster)!} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      <VideoModal projects={projects} openId={openId} onChange={setOpenId} />
    </section>
  );
}
