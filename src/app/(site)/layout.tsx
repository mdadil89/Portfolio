import type { Metadata } from "next";
import { getSettings } from "@/lib/settings.ts";
import { listPublished } from "@/lib/projects.ts";
import { mediaUrl } from "@/lib/constants.ts";
import { SiteHeader } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { RevealObserver } from "@/components/site/reveal";
import { CursorLabel } from "@/components/site/cursor";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = getSettings();
  const published = listPublished();
  const cover = published.find((p) => p.featured && p.poster) ?? published[0];
  const image = mediaUrl(cover?.poster) ?? mediaUrl(s.showreelPoster);
  return {
    title: { default: s.seo.title, template: `%s — ${s.brandName}` },
    description: s.seo.description,
    keywords: s.seo.keywords,
    openGraph: { type: "website", siteName: s.brandName, images: image ? [{ url: image }] : undefined },
    twitter: { card: "summary_large_image", images: image ? [image] : undefined },
  };
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  return (
    <div className="grain relative flex min-h-dvh flex-col overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-amber focus:px-4 focus:py-2 focus:text-[#140d03]">
        Skip to content
      </a>
      <SiteHeader brand={s.brandName} logo={mediaUrl(s.logo)} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer settings={s} />
      <RevealObserver />
      <CursorLabel />
    </div>
  );
}
