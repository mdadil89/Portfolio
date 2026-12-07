import crypto from "node:crypto";
import { db } from "./db.ts";
import type { Service, SiteSettings } from "./constants.ts";
import { ValidationError } from "./projects.ts";

// Defaults describe only what the portfolio videos themselves show. No clients, numbers or contact details are invented:
// empty contact fields are simply hidden on the site until they are filled in from the admin.
export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Reel Studio",
  logo: null,
  heroEyebrow: "Video Editor · Motion & AI Production",
  heroHeadline: "Edits that stop the *scroll* and carry the story.",
  heroIntro:
    "I cut short-form reels, 3D explainers and AI-driven visual stories — hooks in the first second, typography synced to every word, clean sound and a finish that holds attention to the last frame.",
  showreel: null,
  showreelPoster: null,
  aboutHeading: "Story first. Every frame *earns* its place.",
  aboutBody:
    "I build vertical videos that explain, sell and move people. Most of my work starts from a single question — what should the viewer feel in the first three seconds — and every cut, caption and sound after that serves the answer.\n\nMy edits mix hand-built 3D scenes, AI image-to-video shots, motion-graphic UI and real footage. Captions are timed to the voice word by word, music sits under the voice instead of fighting it, and every export is mastered for the platform it is going to.\n\nI work in Hinglish and English, for creators, local businesses and brands who want their content to look considered rather than templated.",
  aboutTools: ["FFmpeg", "Three.js", "Remotion", "HyperFrames", "Whisper word-sync", "AI image-to-video", "Sound design", "Color grading"],
  profileImage: null,
  services: [
    ["Professional Video Editing", "Story-led cuts from raw footage: pacing, structure, dead-air removal and a clean, platform-ready finish."],
    ["Instagram Reels & YouTube Shorts", "9:16 edits built around a first-second hook, safe-zone typography and loop-friendly endings."],
    ["Documentary Editing", "Interview-driven storytelling — selecting the moments that matter and building an honest emotional arc."],
    ["Motion Graphics", "Animated titles, data cards, UI walkthroughs and kinetic typography that make complex ideas easy to follow."],
    ["3D Animation", "Stylised 3D scenes and characters for explainers, product stories and channel identities."],
    ["AI-Powered Video Production", "AI-generated stills and image-to-video shots, directed and finished so they feel cinematic, not synthetic."],
    ["Social Media Content Editing", "Consistent series formats, captions and covers for creators and brands publishing every week."],
    ["Sound Design & Color Grading", "Real recorded SFX, music beds mixed under the voice, loudness mastering and a graded, cohesive look."],
  ].map(([title, description], i) => ({ id: `svc-${i + 1}`, title, description })),
  contact: {
    email: "",
    phone: "",
    whatsapp: "",
    instagram: "",
    youtube: "",
    linkedin: "",
    x: "",
    website: "",
    location: "",
    availability: "Open for freelance projects and collaborations",
  },
  seo: {
    title: "Video Editor Portfolio — Reels, 3D Explainers & AI Video",
    description:
      "Portfolio of short-form reels, 3D animated explainers, motion graphics and AI-powered video production. Available for freelance editing and collaborations.",
    keywords: "video editor, reels editor, 3D explainer, motion graphics, AI video, short-form content",
  },
};

export function getSettings(): SiteSettings {
  const row = db().prepare("SELECT value FROM settings WHERE key='site'").get() as { value: string } | undefined;
  if (!row) return structuredClone(DEFAULT_SETTINGS);
  const saved = JSON.parse(row.value) as Partial<SiteSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    contact: { ...DEFAULT_SETTINGS.contact, ...saved.contact },
    seo: { ...DEFAULT_SETTINGS.seo, ...saved.seo },
  };
}

function str(v: unknown, label: string, max: number, required = false) {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw new ValidationError(`${label} is required.`);
  if (s.length > max) throw new ValidationError(`${label} is too long (max ${max} characters).`);
  return s;
}

function url(v: unknown, label: string) {
  const s = str(v, label, 300);
  if (!s) return "";
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new ValidationError(`${label} must be a full link starting with https://`);
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new ValidationError(`${label} must be an http(s) link.`);
  return u.toString();
}

/** Validates the text parts of the settings. Media fields (logo, showreel, images) are only set by upload endpoints. */
export function validateSettings(input: Record<string, unknown>, current: SiteSettings): SiteSettings {
  const c = (input.contact ?? {}) as Record<string, unknown>;
  const seo = (input.seo ?? {}) as Record<string, unknown>;
  const email = str(c.email, "Email", 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError("Email address looks invalid.");
  const whatsapp = str(c.whatsapp, "WhatsApp number", 20).replace(/[^\d+]/g, "");
  if (whatsapp && !/^\+?\d{7,15}$/.test(whatsapp)) throw new ValidationError("WhatsApp must be a phone number with country code, e.g. +919876543210.");
  const services = Array.isArray(input.services) ? input.services : [];
  if (services.length > 16) throw new ValidationError("Up to 16 services.");
  const tools = Array.isArray(input.aboutTools) ? input.aboutTools : [];
  return {
    ...current,
    brandName: str(input.brandName, "Brand name", 60, true),
    heroEyebrow: str(input.heroEyebrow, "Hero label", 80),
    heroHeadline: str(input.heroHeadline, "Hero headline", 140, true),
    heroIntro: str(input.heroIntro, "Hero introduction", 400),
    aboutHeading: str(input.aboutHeading, "About heading", 140),
    aboutBody: str(input.aboutBody, "About text", 3000),
    aboutTools: tools.map((t) => str(t, "Skill", 40)).filter(Boolean).slice(0, 20),
    services: services.map((s: Partial<Service>) => ({
      id: typeof s.id === "string" && /^[\w-]{1,40}$/.test(s.id) ? s.id : crypto.randomUUID(),
      title: str(s.title, "Service title", 80, true),
      description: str(s.description, "Service description", 300),
    })),
    contact: {
      email,
      phone: str(c.phone, "Phone", 30),
      whatsapp,
      instagram: url(c.instagram, "Instagram"),
      youtube: url(c.youtube, "YouTube"),
      linkedin: url(c.linkedin, "LinkedIn"),
      x: url(c.x, "X / Twitter"),
      website: url(c.website, "Website"),
      location: str(c.location, "Location", 80),
      availability: str(c.availability, "Availability", 120),
    },
    seo: {
      title: str(seo.title, "SEO title", 90, true),
      description: str(seo.description, "SEO description", 300),
      keywords: str(seo.keywords, "SEO keywords", 300),
    },
  };
}

export function saveSettings(s: SiteSettings) {
  db()
    .prepare("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
    .run(JSON.stringify(s));
}
