"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const tc = (t: number, fps = 30) => {
  const f = Math.floor((t % 1) * fps);
  const s = Math.floor(t);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, f].map((n) => String(n).padStart(2, "0")).join(":");
};

/** Muted, looping showreel in a phone-style frame with a running timecode. */
export function ShowreelPlayer({ src, poster }: { src: string; poster: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
    let raf = 0;
    const tick = () => {
      if (tcRef.current) tcRef.current.textContent = tc(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <figure className="relative">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[3rem] bg-amber/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-[2.4rem] border border-line-strong bg-black p-2 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]">
        <div className="relative aspect-[9/16] overflow-hidden rounded-[1.9rem] bg-surface">
          <video
            ref={ref}
            src={src}
            poster={poster ?? undefined}
            muted
            loop
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="h-full w-full object-cover"
            aria-label="Showreel: a montage of selected projects"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent px-4 pt-4 pb-8 font-mono text-[10px] tracking-widest text-bone/85">
            <span className="flex items-center gap-1.5">
              <span className="rec-dot size-1.5 rounded-full bg-[#ff4d3d]" /> REEL
            </span>
            <span ref={tcRef}>00:00:00:00</span>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause showreel" : "Play showreel"}
            className="glass absolute right-3 bottom-3 grid size-10 place-items-center rounded-full text-bone transition hover:scale-105"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
          </button>
        </div>
      </div>
      <figcaption className="eyebrow mt-4 text-center !text-[10px]">Showreel · selected moments</figcaption>
    </figure>
  );
}
