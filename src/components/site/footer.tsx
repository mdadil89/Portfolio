import { mediaUrl, NAV_LINKS, type SiteSettings } from "@/lib/constants.ts";
import Link from "next/link";
import { Brand } from "./header";
import { socialLinks } from "./contact";

export function Footer({ settings: s }: { settings: SiteSettings }) {
  const socials = socialLinks(s.contact);
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-14 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xs">
          <Brand brand={s.brandName} logo={mediaUrl(s.logo)} />
          <p className="mt-4 text-sm text-muted">{s.heroEyebrow}</p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm">
            {[...NAV_LINKS, ["Hire Me", "/contact"] as const].map(([l, h]) => (
              <li key={l}>
                <Link href={h} className="text-muted transition hover:text-bone">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {socials.length > 0 && (
          <ul className="flex gap-2">
            {socials.map(({ label, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-full border border-line text-muted transition hover:border-amber hover:text-amber"
                >
                  <Icon className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-5 py-6 font-mono text-[11px] text-dim sm:px-8">
          © {new Date().getFullYear()} {s.brandName}. All rights reserved. All videos shown are original edits.
        </p>
      </div>
    </footer>
  );
}
