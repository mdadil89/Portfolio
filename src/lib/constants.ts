// Client-safe shared constants and types (no Node imports here).

export const CATEGORIES = [
  "Instagram Reels",
  "Documentary Editing",
  "Motion Graphics",
  "3D Animation",
  "Cinematic Editing",
  "Short-Form Content",
  "AI-Generated Videos",
  "Other Projects",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type ProjectStatus = "published" | "draft";
export type MediaState = "empty" | "processing" | "ready" | "error";

export type Project = {
  id: string;
  title: string;
  description: string;
  category: Category;
  tags: string[];
  featured: boolean;
  status: ProjectStatus;
  position: number;
  duration: number | null;
  width: number | null;
  height: number | null;
  video: string | null;
  preview: string | null;
  poster: string | null;
  size: number;
  mediaState: MediaState;
  mediaError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Service = { id: string; title: string; description: string };

export type SiteSettings = {
  brandName: string;
  logo: string | null;
  heroEyebrow: string;
  heroHeadline: string;
  heroIntro: string;
  showreel: string | null;
  showreelPoster: string | null;
  aboutHeading: string;
  aboutBody: string;
  aboutTools: string[];
  profileImage: string | null;
  services: Service[];
  contact: {
    email: string;
    phone: string;
    whatsapp: string;
    instagram: string;
    youtube: string;
    linkedin: string;
    x: string;
    website: string;
    location: string;
    availability: string;
  };
  seo: { title: string; description: string; keywords: string };
};

export const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v", "mkv"];
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

/** Media files live under /media/<relative path>. */
export const mediaUrl = (rel: string | null | undefined) => (rel ? `/media/${rel}` : null);

export function formatDuration(sec: number | null | undefined) {
  if (!sec || !Number.isFinite(sec)) return "--:--";
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function formatBytes(n: number) {
  if (!n) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`;
}

/** Readable project URL: /work/<title-slug>-<first 8 chars of id>. The id part is what is looked up. */
export function projectPath(p: { id: string; title: string }) {
  const slug = p.title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `/work/${slug ? `${slug}-` : ""}${p.id.slice(0, 8)}`;
}

/** The short id at the end of a /work/[slug] segment. */
export const shortIdFrom = (segment: string) => segment.match(/([0-9a-f]{8})$/i)?.[1]?.toLowerCase() ?? null;

/** Public site navigation. */
export const NAV_LINKS = [
  ["Home", "/"],
  ["Work", "/work"],
  ["About", "/about"],
  ["Services", "/services"],
  ["Contact", "/contact"],
] as const;
