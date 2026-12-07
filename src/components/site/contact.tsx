import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/constants.ts";
import { InstagramIcon, LinkedinIcon, WhatsappIcon, XIcon, YoutubeIcon } from "../brand-icons";
import { ContactForm } from "./contact-form";

export function socialLinks(c: SiteSettings["contact"]) {
  return [
    c.instagram && { label: "Instagram", href: c.instagram, Icon: InstagramIcon },
    c.youtube && { label: "YouTube", href: c.youtube, Icon: YoutubeIcon },
    c.linkedin && { label: "LinkedIn", href: c.linkedin, Icon: LinkedinIcon },
    c.x && { label: "X", href: c.x, Icon: XIcon },
    c.website && { label: "Website", href: c.website, Icon: ArrowUpRight },
  ].filter(Boolean) as { label: string; href: string; Icon: React.ComponentType<{ className?: string }> }[];
}

export function Contact({ settings: s, page = false }: { settings: SiteSettings; page?: boolean }) {
  const Heading = page ? "h1" : "h2";
  const c = s.contact;
  const wa = c.whatsapp ? `https://wa.me/${c.whatsapp.replace(/\D/g, "")}` : null;
  const direct = [
    c.email && { label: c.email, href: `mailto:${c.email}`, Icon: Mail, kind: "Email" },
    wa && { label: c.whatsapp, href: wa, Icon: WhatsappIcon, kind: "WhatsApp" },
    c.phone && { label: c.phone, href: `tel:${c.phone.replace(/[^\d+]/g, "")}`, Icon: Phone, kind: "Phone" },
  ].filter(Boolean) as { label: string; href: string; Icon: React.ComponentType<{ className?: string }>; kind: string }[];
  const socials = socialLinks(c);

  return (
    <section id="contact" className={`relative isolate ${page ? "" : "border-t border-line"}`} aria-labelledby="contact-title">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[30rem] bg-[radial-gradient(ellipse_at_bottom,rgba(242,163,58,0.12),transparent_65%)]" />
      <div className={`mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2 ${page ? "pt-36 pb-24 sm:pt-44 lg:pb-32" : "py-24 lg:py-32"}`}>
        <div data-reveal>
          <p className="eyebrow">Contact</p>
          <Heading id="contact-title" className="display mt-4 text-[clamp(2.8rem,6.4vw,5.6rem)]">
            Let&apos;s make something <em className="font-serif font-normal normal-case italic text-amber">worth watching</em>
          </Heading>
          <p className="mt-6 max-w-md text-muted">
            Projects, collaborations or business inquiries — tell me what you are making and where it will be posted.
          </p>
          {c.availability && (
            <p className="mt-8 inline-flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2 text-sm">
              <span className="size-2 rounded-full bg-ok shadow-[0_0_12px] shadow-ok" aria-hidden />
              {c.availability}
            </p>
          )}
          {direct.length > 0 && (
            <ul className="mt-10 space-y-3">
              {direct.map(({ label, href, Icon, kind }) => (
                <li key={kind}>
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="group flex items-center gap-4 rounded-2xl border border-line bg-surface/60 p-4 transition hover:border-amber/50"
                  >
                    <span className="grid size-11 place-items-center rounded-xl bg-surface-2 text-amber">
                      <Icon className="size-5" />
                    </span>
                    <span>
                      <span className="eyebrow block !text-[10px]">{kind}</span>
                      <span className="text-bone">{label}</span>
                    </span>
                    <ArrowUpRight className="ml-auto size-4 text-dim transition group-hover:text-amber" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {c.location && (
            <p className="mt-6 flex items-center gap-2 text-sm text-muted">
              <MapPin className="size-4" /> {c.location}
            </p>
          )}
          {socials.length > 0 && (
            <ul className="mt-8 flex gap-2">
              {socials.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid size-11 place-items-center rounded-full border border-line text-muted transition hover:border-amber hover:text-amber"
                  >
                    <Icon className="size-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
