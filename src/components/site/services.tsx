import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/lib/constants.ts";

export function Services({ services, variant = "page" }: { services: Service[]; variant?: "page" | "home" }) {
  if (!services.length) return null;
  const home = variant === "home";
  const list = home ? services.slice(0, 4) : services;
  return (
    <section
      id="services"
      className={`mx-auto max-w-7xl px-5 sm:px-8 ${home ? "py-24 lg:py-32" : "pt-12 pb-4 lg:pt-16"}`}
      aria-labelledby={home ? "services-title" : undefined}
      aria-label={home ? undefined : "Services"}
    >
      {home && (
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end" data-reveal>
          <div>
            <p className="eyebrow">Services</p>
            <h2 id="services-title" className="display mt-4 text-[clamp(2.8rem,6vw,5.2rem)]">
              What I <em className="font-serif font-normal normal-case italic text-amber">make</em>
            </h2>
          </div>
          <div className="flex flex-col items-start gap-5 lg:items-end">
            <p className="max-w-sm text-muted lg:text-right">From a single reel to a weekly series — edited, designed, scored and delivered ready to post.</p>
            {services.length > list.length && (
              <Link href="/services" className="btn-ghost">
                All services <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        </div>
      )}
      <ul className={`${home ? "mt-14" : ""} grid gap-px overflow-hidden rounded-[1.6rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4`}>
        {list.map((s, i) => (
          <li
            key={s.id}
            className="group relative bg-ink p-7 transition duration-500 hover:bg-surface"
            data-reveal
            style={{ "--d": `${(i % 4) * 60}ms` } as React.CSSProperties}
          >
            <span className="font-mono text-xs text-dim transition group-hover:text-amber">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-10 text-lg leading-snug font-semibold text-bone">{s.title}</h3>
            {s.description && <p className="mt-3 text-sm leading-relaxed text-muted">{s.description}</p>}
            <span
              aria-hidden
              className="absolute inset-x-7 bottom-0 h-px origin-left scale-x-0 bg-amber transition duration-500 group-hover:scale-x-100"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
