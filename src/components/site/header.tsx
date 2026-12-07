"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { NAV_LINKS } from "@/lib/constants.ts";


const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

export function Brand({ brand, logo }: { brand: string; logo: string | null }) {
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt={brand} className="h-8 w-auto max-w-40 object-contain" />
  ) : (
    <span className="display flex items-center gap-2 text-2xl tracking-wide">
      <span className="inline-block size-2.5 rounded-full bg-amber" aria-hidden />
      {brand}
    </span>
  );
}

export function SiteHeader({ brand, logo }: { brand: string; logo: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  // close the mobile menu after navigating (state is adjusted during render, not in an effect)
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <nav
        aria-label="Main"
        className={`mx-auto flex max-w-7xl items-center justify-between rounded-full px-4 py-2.5 transition-all duration-500 sm:px-6 ${
          scrolled || open ? "glass shadow-2xl shadow-black/40" : "border border-transparent"
        }`}
      >
        <Link href="/" className="shrink-0" aria-label={`${brand} — home`}>
          <Brand brand={brand} logo={logo} />
        </Link>
        <ul className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(([label, href]) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-full px-4 py-2 text-sm transition ${active ? "bg-white/[0.07] text-bone" : "text-muted hover:text-bone"}`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-2">
          <Link href="/contact" className="hire-pop group btn-primary !gap-2 !py-2.5 text-[13px] font-semibold">
            <span className="relative flex size-2" aria-hidden>
              <span className="absolute inset-0 animate-ping rounded-full bg-[#140d03]/50" />
              <span className="relative size-2 rounded-full bg-[#140d03]" />
            </span>
            Hire Me
            <ArrowUpRight className="hidden size-4 transition duration-300 group-hover:rotate-45 sm:block" />
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-line md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="glass mx-auto mt-2 max-w-7xl rounded-3xl p-3 md:hidden">
          <ul>
            {NAV_LINKS.map(([label, href]) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`display flex items-center justify-between rounded-2xl px-4 py-3 text-3xl hover:bg-white/5 ${active ? "text-amber" : "text-bone/90"}`}
                  >
                    {label}
                    {active && <span className="size-2 rounded-full bg-amber" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </header>
  );
}
