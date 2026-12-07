"use client";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
import { IMAGE_EXTENSIONS, VIDEO_EXTENSIONS, mediaUrl, type SiteSettings } from "@/lib/constants.ts";
import { api, extOf, uploadFile } from "./api";

type Asset = "logo" | "profileImage" | "showreel";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="eyebrow mb-2 block !text-[10px]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-dim">{hint}</span>}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function SettingsEditor({ initial }: { initial: SiteSettings }) {
  const [s, setS] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [assetBusy, setAssetBusy] = useState<{ kind: Asset; pct: number } | null>(null);
  const inputs = { logo: useRef<HTMLInputElement>(null), profileImage: useRef<HTMLInputElement>(null), showreel: useRef<HTMLInputElement>(null) };

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const setContact = (k: keyof SiteSettings["contact"], v: string) => setS((x) => ({ ...x, contact: { ...x.contact, [k]: v } }));
  const setSeo = (k: keyof SiteSettings["seo"], v: string) => setS((x) => ({ ...x, seo: { ...x.seo, [k]: v } }));

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const r = await api<{ settings: SiteSettings }>("/api/admin/settings", { method: "PUT", json: s });
      setS(r.settings);
      setMsg({ kind: "ok", text: "Saved — changes are live on the site." });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function uploadAsset(kind: Asset, f: File | undefined) {
    if (!f) return;
    const allowed = kind === "showreel" ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS;
    if (!allowed.includes(extOf(f.name))) return setMsg({ kind: "error", text: `Use ${allowed.join(", ").toUpperCase()}.` });
    setAssetBusy({ kind, pct: 0 });
    setMsg(null);
    try {
      const r = await uploadFile<{ settings: SiteSettings }>(`/api/admin/assets?kind=${kind}&ext=${extOf(f.name)}`, f, "PUT", (pct) =>
        setAssetBusy({ kind, pct }),
      );
      // keep unsaved text edits; only take the new media fields
      setS((x) => ({ ...x, logo: r.settings.logo, profileImage: r.settings.profileImage, showreel: r.settings.showreel, showreelPoster: r.settings.showreelPoster }));
      setMsg({ kind: "ok", text: "Uploaded and live." });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setAssetBusy(null);
      const el = inputs[kind].current;
      if (el) el.value = "";
    }
  }

  async function removeAsset(kind: Asset) {
    try {
      const r = await api<{ settings: SiteSettings }>(`/api/admin/assets?kind=${kind}`, { method: "DELETE" });
      setS((x) => ({ ...x, logo: r.settings.logo, profileImage: r.settings.profileImage, showreel: r.settings.showreel, showreelPoster: r.settings.showreelPoster }));
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  }

  // a render helper, not a component, so the file input is not remounted on every render
  const assetControl = (kind: Asset, label: string, preview: React.ReactNode) => {
    const busy = assetBusy?.kind === kind;
    const has = kind === "showreel" ? s.showreel : s[kind];
    return (
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-24 min-w-24 place-items-center overflow-hidden rounded-xl border border-line bg-surface-2 text-xs text-dim">{preview}</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost !py-2 text-xs" onClick={() => inputs[kind].current?.click()} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : kind === "showreel" ? <Upload className="size-4" /> : <ImagePlus className="size-4" />}
            {busy ? (assetBusy.pct < 100 ? `Uploading ${assetBusy.pct}%` : "Processing…") : has ? `Replace ${label}` : `Upload ${label}`}
          </button>
          {has && !busy && (
            <button type="button" className="btn-ghost !py-2 text-xs text-danger" onClick={() => removeAsset(kind)}>
              <Trash2 className="size-4" /> Remove
            </button>
          )}
        </div>
        <input
          ref={inputs[kind]}
          type="file"
          className="sr-only"
          aria-label={label}
          accept={kind === "showreel" ? "video/*,.mkv,.mov,.m4v" : "image/jpeg,image/png,image/webp"}
          onChange={(e) => uploadAsset(kind, e.target.files?.[0])}
        />
      </div>
    );
  }

  const moveService = (i: number, d: number) => {
    const next = [...s.services];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set("services", next);
  };

  const contactFields: [keyof SiteSettings["contact"], string, string][] = [
    ["email", "Email", "you@example.com"],
    ["whatsapp", "WhatsApp number", "+91 98765 43210 (with country code)"],
    ["phone", "Phone", ""],
    ["instagram", "Instagram URL", "https://instagram.com/yourhandle"],
    ["youtube", "YouTube URL", "https://youtube.com/@yourchannel"],
    ["linkedin", "LinkedIn URL", "https://linkedin.com/in/you"],
    ["x", "X / Twitter URL", "https://x.com/you"],
    ["website", "Other website", "https://"],
    ["location", "Location", "City, Country"],
    ["availability", "Availability line", "Open for freelance projects"],
  ];

  return (
    <div className="mx-auto max-w-4xl pb-28">
      <p className="eyebrow">Website content</p>
      <h1 className="display mt-2 text-5xl">Site content</h1>
      <p className="mt-3 text-sm text-muted">Everything here updates the public portfolio as soon as you save. Empty contact fields are hidden on the site.</p>

      <div className="mt-8 space-y-6">
        <Section title="Brand">
          <Field label="Brand name">
            <input className="field" value={s.brandName} maxLength={60} onChange={(e) => set("brandName", e.target.value)} />
          </Field>
          <div>
            <span className="eyebrow mb-2 block !text-[10px]">Logo (optional — replaces the brand name in the header)</span>
            {assetControl("logo", "logo", 
                s.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(s.logo)!} alt="Logo" className="max-h-20 max-w-40 object-contain p-2" />
                ) : (
                  "No logo"
                )
              )}
          </div>
        </Section>

        <Section title="Hero">
          <Field label="Label above the headline">
            <input className="field" value={s.heroEyebrow} maxLength={80} onChange={(e) => set("heroEyebrow", e.target.value)} />
          </Field>
          <Field label="Headline" hint="Wrap a word in *asterisks* to set it in the amber italic accent.">
            <input className="field" value={s.heroHeadline} maxLength={140} onChange={(e) => set("heroHeadline", e.target.value)} />
          </Field>
          <Field label="Introduction">
            <textarea className="field" rows={3} value={s.heroIntro} maxLength={400} onChange={(e) => set("heroIntro", e.target.value)} />
          </Field>
          <div>
            <span className="eyebrow mb-2 block !text-[10px]">Showreel (plays muted on loop in the hero)</span>
            {assetControl("showreel", "showreel", 
                s.showreel ? (
                  <video src={mediaUrl(s.showreel)!} poster={mediaUrl(s.showreelPoster) ?? undefined} muted loop autoPlay playsInline className="h-24 w-[54px] object-cover" />
                ) : (
                  "None"
                )
              )}
          </div>
        </Section>

        <Section title="About">
          <Field label="Heading" hint="*asterisks* work here too.">
            <input className="field" value={s.aboutHeading} maxLength={140} onChange={(e) => set("aboutHeading", e.target.value)} />
          </Field>
          <Field label="About text" hint="Leave an empty line between paragraphs.">
            <textarea className="field" rows={9} value={s.aboutBody} maxLength={3000} onChange={(e) => set("aboutBody", e.target.value)} />
          </Field>
          <Field label="Skills & tools" hint="Comma separated.">
            <input
              className="field"
              value={s.aboutTools.join(", ")}
              onChange={(e) => set("aboutTools", e.target.value.split(",").map((t) => t.trimStart()))}
              onBlur={() => set("aboutTools", s.aboutTools.map((t) => t.trim()).filter(Boolean))}
            />
          </Field>
          <div>
            <span className="eyebrow mb-2 block !text-[10px]">Profile image (optional)</span>
            {assetControl("profileImage", "photo", 
                s.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(s.profileImage)!} alt="Profile" className="h-24 w-24 object-cover" />
                ) : (
                  "No photo"
                )
              )}
          </div>
        </Section>

        <Section title="Services">
          <ul className="space-y-3">
            {s.services.map((svc, i) => (
              <li key={svc.id} className="rounded-xl border border-line bg-surface-2/40 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1 space-y-3">
                    <input
                      className="field"
                      aria-label={`Service ${i + 1} title`}
                      value={svc.title}
                      maxLength={80}
                      onChange={(e) => set("services", s.services.map((x) => (x.id === svc.id ? { ...x, title: e.target.value } : x)))}
                    />
                    <textarea
                      className="field"
                      aria-label={`Service ${i + 1} description`}
                      rows={2}
                      value={svc.description}
                      maxLength={300}
                      onChange={(e) => set("services", s.services.map((x) => (x.id === svc.id ? { ...x, description: e.target.value } : x)))}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <button type="button" onClick={() => moveService(i, -1)} disabled={i === 0} className="p-1.5 text-dim hover:text-bone disabled:opacity-20" aria-label="Move service up">
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" onClick={() => moveService(i, 1)} disabled={i === s.services.length - 1} className="p-1.5 text-dim hover:text-bone disabled:opacity-20" aria-label="Move service down">
                      <ArrowDown className="size-4" />
                    </button>
                    <button type="button" onClick={() => set("services", s.services.filter((x) => x.id !== svc.id))} className="p-1.5 text-dim hover:text-danger" aria-label={`Remove ${svc.title || "service"}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn-ghost !py-2 text-xs"
            disabled={s.services.length >= 16}
            onClick={() => set("services", [...s.services, { id: `svc-${Date.now()}`, title: "New service", description: "" }])}
          >
            <Plus className="size-4" /> Add service
          </button>
        </Section>

        <Section title="Contact & social links">
          <div className="grid gap-5 sm:grid-cols-2">
            {contactFields.map(([k, label, ph]) => (
              <Field key={k} label={label}>
                <input className="field" value={s.contact[k]} placeholder={ph} onChange={(e) => setContact(k, e.target.value)} />
              </Field>
            ))}
          </div>
        </Section>

        <Section title="SEO">
          <Field label="Page title" hint="Shown in search results and browser tabs (max 90 characters).">
            <input className="field" value={s.seo.title} maxLength={90} onChange={(e) => setSeo("title", e.target.value)} />
          </Field>
          <Field label="Meta description" hint="Used for search results and social sharing previews.">
            <textarea className="field" rows={3} value={s.seo.description} maxLength={300} onChange={(e) => setSeo("description", e.target.value)} />
          </Field>
          <Field label="Keywords">
            <input className="field" value={s.seo.keywords} maxLength={300} onChange={(e) => setSeo("keywords", e.target.value)} />
          </Field>
        </Section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/85 backdrop-blur-md lg:left-[248px]">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-5 py-4 sm:px-8">
          {msg && (
            <p role="status" className={`flex-1 text-sm ${msg.kind === "ok" ? "text-ok" : "text-danger"}`}>
              {msg.text}
            </p>
          )}
          <button type="button" className="btn-primary ml-auto" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save changes
          </button>
        </div>
      </div>
    </div>
  );
}
