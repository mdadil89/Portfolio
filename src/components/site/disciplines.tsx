"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export type Discipline = { category: string; count: number; poster: string | null };

/** Big typographic list of the categories in the portfolio; hovering shows a frame that follows the cursor. */
export function Disciplines({ items }: { items: Discipline[] }) {
  const peek = useRef<HTMLImageElement>(null);

  const show = (poster: string | null) => {
    const el = peek.current;
    if (!el || !poster || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    el.src = poster;
    el.style.opacity = "1";
  };
  const hide = () => {
    if (peek.current) peek.current.style.opacity = "0";
  };
  // scrolling moves the rows under a still cursor without a mouse event, so the frame would show the wrong row
  useEffect(() => {
    addEventListener("scroll", hide, { passive: true });
    return () => removeEventListener("scroll", hide);
  }, []);
  const move = (e: React.MouseEvent) => {
    if (peek.current) peek.current.style.translate = `${e.clientX + 90}px ${e.clientY - 150}px`;
  };

  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32" aria-labelledby="formats-title" onMouseMove={move}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between" data-reveal>
        <div>
          <p className="eyebrow">Formats</p>
          <h2 id="formats-title" className="display mt-4 text-[clamp(2.8rem,6vw,5.2rem)]">
            Pick a <em className="font-serif font-normal normal-case italic text-amber">format</em>
          </h2>
        </div>
        <p className="max-w-sm text-muted lg:text-right">Jump straight to the kind of video you need — every category opens its own filtered reel.</p>
      </div>

      <ul className="mt-12 border-t border-line" onMouseLeave={hide}>
        {items.map(({ category, count, poster }, i) => (
          <li key={category} className="border-b border-line" data-reveal style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
            <Link
              href={`/work?c=${encodeURIComponent(category)}`}
              onMouseEnter={() => show(poster)}
              onFocus={hide}
              data-cursor="Watch"
              className="group flex items-center gap-4 py-6 transition-colors sm:gap-8 sm:py-8"
            >
              <span className="w-8 font-mono text-xs text-dim transition group-hover:text-amber">{String(i + 1).padStart(2, "0")}</span>
              <span className="display flex-1 text-[clamp(2rem,5.2vw,4.4rem)] text-bone/85 transition duration-500 ease-out-expo group-hover:translate-x-3 group-hover:text-amber">
                {category}
              </span>
              <span className="hidden font-mono text-xs text-dim sm:block">
                {count} project{count > 1 ? "s" : ""}
              </span>
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-line transition duration-500 group-hover:rotate-45 group-hover:border-amber group-hover:bg-amber group-hover:text-[#140d03]">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={peek}
        alt=""
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-40 aspect-[9/16] w-44 rounded-2xl border border-line-strong object-cover opacity-0 shadow-2xl shadow-black/80 transition-[opacity,translate] duration-300 ease-out-expo"
      />
    </section>
  );
}
