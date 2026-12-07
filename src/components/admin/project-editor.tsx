"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Camera, ImagePlus, Loader2, Play, RefreshCw, Save, Star, Trash2 } from "lucide-react";
import {
  CATEGORIES,
  IMAGE_EXTENSIONS,
  VIDEO_EXTENSIONS,
  formatBytes,
  formatDuration,
  mediaUrl,
  type Project,
} from "@/lib/constants.ts";
import { api, extOf, uploadFile } from "./api";
import { ConfirmButton } from "./confirm";
import { TagsInput } from "./tags-input";

export function ProjectEditor({ initial, maxBytes }: { initial: Project; maxBytes: number }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [form, setForm] = useState({
    title: initial.title,
    category: initial.category as string,
    description: initial.description,
    tags: initial.tags,
    featured: initial.featured,
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const player = useRef<HTMLVideoElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  const dirty =
    form.title !== p.title ||
    form.category !== p.category ||
    form.description !== p.description ||
    form.featured !== p.featured ||
    form.tags.join("\u0000") !== p.tags.join("\u0000");

  // poll while processing so the new video appears when ready
  useEffect(() => {
    if (p.mediaState !== "processing") return;
    const t = setInterval(async () => {
      const r = await api<{ project: Project }>(`/api/admin/projects/${p.id}`).catch(() => null);
      if (r && r.project.mediaState !== "processing") {
        setP(r.project);
        setMsg(
          r.project.mediaError
            ? { kind: "error", text: `Processing failed: ${r.project.mediaError}` }
            : { kind: "ok", text: "Video processed and ready." },
        );
      }
    }, 2500);
    return () => clearInterval(t);
  }, [p.mediaState, p.id]);

  async function save(status?: "published" | "draft") {
    setBusy(status ?? "save");
    setMsg(null);
    try {
      const r = await api<{ project: Project }>(`/api/admin/projects/${p.id}`, {
        method: "PATCH",
        json: { ...form, ...(status ? { status } : {}) },
      });
      setP(r.project);
      setMsg({
        kind: "ok",
        text: status === "published" ? "Published — it is live on the portfolio." : status === "draft" ? "Saved as draft (hidden from the site)." : "Changes saved.",
      });
      router.refresh();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function replaceVideo(f: File | undefined) {
    if (!f) return;
    if (!VIDEO_EXTENSIONS.includes(extOf(f.name))) return setMsg({ kind: "error", text: "Unsupported video type." });
    if (f.size > maxBytes) return setMsg({ kind: "error", text: `File is too large (max ${formatBytes(maxBytes)}).` });
    setMsg(null);
    setProgress(0);
    try {
      await uploadFile(`/api/admin/projects/${p.id}/video?ext=${extOf(f.name)}`, f, "PUT", setProgress);
      setP((x) => ({ ...x, mediaState: "processing" }));
      setMsg({ kind: "ok", text: "Uploaded. Processing — the current video stays live until the new one is ready." });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setProgress(null);
      if (videoInput.current) videoInput.current.value = "";
    }
  }

  async function uploadPoster(f: File | undefined) {
    if (!f) return;
    if (!IMAGE_EXTENSIONS.includes(extOf(f.name))) return setMsg({ kind: "error", text: "Use a JPG, PNG or WebP image." });
    setBusy("poster");
    try {
      const r = await uploadFile<{ project: Project }>(`/api/admin/projects/${p.id}/poster?ext=${extOf(f.name)}`, f, "PUT", () => {});
      setP(r.project);
      setMsg({ kind: "ok", text: "Thumbnail updated." });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(null);
      if (imageInput.current) imageInput.current.value = "";
    }
  }

  async function frameAsPoster() {
    const at = player.current?.currentTime ?? 0;
    setBusy("frame");
    try {
      const r = await api<{ project: Project }>(`/api/admin/projects/${p.id}/poster`, { method: "POST", json: { at } });
      setP(r.project);
      setMsg({ kind: "ok", text: `Thumbnail set from frame at ${at.toFixed(1)}s.` });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    try {
      await api(`/api/admin/projects/${p.id}`, { method: "DELETE" });
      router.push("/admin/projects");
      router.refresh();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  }

  const ratio = `${p.width ?? 9} / ${p.height ?? 16}`;
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/admin/projects" className="inline-flex items-center gap-2 text-sm text-muted hover:text-bone">
        <ArrowLeft className="size-4" /> All projects
      </Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-2">
            <span className={`size-2 rounded-full ${p.status === "published" ? "bg-ok" : "bg-dim"}`} />
            {p.status === "published" ? "Published" : "Draft"}
          </p>
          <h1 className="display mt-2 truncate text-4xl sm:text-5xl">{p.title}</h1>
        </div>
        <ConfirmButton
          title="Delete this project?"
          message="The project and its portfolio copies (video, preview, thumbnail) will be removed. Original source files on your computer are not touched. This cannot be undone."
          onConfirm={remove}
          className="btn-ghost !py-2 text-danger hover:!border-danger/60"
        >
          <Trash2 className="size-4" /> Delete
        </ConfirmButton>
      </header>

      {msg && (
        <p
          role="status"
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            msg.kind === "ok" ? "border-ok/30 bg-ok/10 text-ok" : "border-danger/40 bg-danger/10 text-danger"
          }`}
        >
          {msg.text}
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,340px)_1fr]">
        {/* media column */}
        <div className="space-y-5">
          <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border border-line bg-black" style={{ aspectRatio: ratio }}>
            {p.video ? (
              <video
                ref={player}
                key={p.video}
                src={mediaUrl(p.video)!}
                poster={mediaUrl(p.poster) ?? undefined}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full"
              />
            ) : (
              <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
                {p.mediaState === "error" ? (
                  <span className="text-danger">
                    <AlertTriangle className="mx-auto mb-2 size-6" />
                    {p.mediaError ?? "Processing failed."} Upload the video again.
                  </span>
                ) : (
                  <span>
                    <Loader2 className="mx-auto mb-2 size-6 animate-spin" /> Processing video…
                  </span>
                )}
              </div>
            )}
            {p.video && p.mediaState === "processing" && (
              <span className="glass absolute top-3 left-3 flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px]">
                <Loader2 className="size-3 animate-spin" /> New version processing
              </span>
            )}
          </div>
          <p className="text-center font-mono text-[11px] text-dim">
            {formatDuration(p.duration)} · {p.width && p.height ? `${p.width}×${p.height}` : "—"} · {formatBytes(p.size)}
          </p>

          {progress !== null && (
            <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
              <div className="flex justify-between font-mono text-xs text-muted">
                <span>Uploading replacement…</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-amber" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="grid gap-2">
            <button type="button" className="btn-ghost" onClick={() => videoInput.current?.click()} disabled={progress !== null || p.mediaState === "processing"}>
              <RefreshCw className="size-4" /> Replace video
            </button>
            <input ref={videoInput} type="file" accept="video/*,.mkv,.mov,.m4v" className="sr-only" aria-label="Replacement video" onChange={(e) => replaceVideo(e.target.files?.[0])} />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-ghost !px-3 text-xs" onClick={frameAsPoster} disabled={!p.video || busy === "frame"}>
                {busy === "frame" ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} Use current frame
              </button>
              <button type="button" className="btn-ghost !px-3 text-xs" onClick={() => imageInput.current?.click()} disabled={busy === "poster"}>
                {busy === "poster" ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} Upload thumbnail
              </button>
            </div>
            <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Thumbnail image" onChange={(e) => uploadPoster(e.target.files?.[0])} />
            <p className="text-xs text-dim">Pause the player on the frame you want, then “Use current frame”.</p>
          </div>
        </div>

        {/* metadata column */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="space-y-5"
        >
          <label className="block">
            <span className="eyebrow mb-2 block !text-[10px]">Title</span>
            <input value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={120} required className="field" />
          </label>
          <label className="block">
            <span className="eyebrow mb-2 block !text-[10px]">Category</span>
            <select value={form.category} onChange={(e) => set("category", e.target.value)} className="field">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="eyebrow mb-2 flex justify-between !text-[10px]">
              Description <span>{form.description.length}/1000</span>
            </span>
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} rows={5} className="field" />
          </label>
          <div>
            <label htmlFor="tags" className="eyebrow mb-2 block !text-[10px]">
              Techniques / tags
            </label>
            <TagsInput id="tags" value={form.tags} onChange={(t) => set("tags", t)} />
          </div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface p-4">
            <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} className="size-4 accent-amber" />
            <Star className={`size-4 ${form.featured ? "fill-amber text-amber" : "text-dim"}`} />
            <span className="text-sm">
              Featured project <span className="text-dim">— highlighted on the site and used in previews</span>
            </span>
          </label>

          <div className="flex flex-wrap gap-2 border-t border-line pt-5">
            <button className="btn-ghost" disabled={!dirty || !!busy}>
              {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save changes
            </button>
            {p.status === "draft" ? (
              <button type="button" className="btn-primary" onClick={() => save("published")} disabled={!!busy || !p.video}>
                {busy === "published" && <Loader2 className="size-4 animate-spin" />} Save & publish
              </button>
            ) : (
              <button type="button" className="btn-ghost" onClick={() => save("draft")} disabled={!!busy}>
                {busy === "draft" && <Loader2 className="size-4 animate-spin" />} Unpublish (save as draft)
              </button>
            )}
          </div>

          {/* how the card will look on the site */}
          <section aria-labelledby="card-preview" className="rounded-2xl border border-line bg-surface p-5">
            <h2 id="card-preview" className="eyebrow !text-[10px]">
              Card preview
            </h2>
            <div className="mt-4 flex gap-4">
              <div className="relative w-28 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2" style={{ aspectRatio: ratio }}>
                {p.poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(p.poster)!} alt="" className="absolute inset-0 h-full w-full object-cover" />
                )}
                <span className="absolute inset-0 grid place-items-center">
                  <span className="glass grid size-9 place-items-center rounded-full">
                    <Play className="size-3.5 fill-current" />
                  </span>
                </span>
                <span className="absolute top-1.5 right-1.5 rounded bg-black/60 px-1 font-mono text-[9px]">{formatDuration(p.duration)}</span>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] text-amber uppercase">{form.category}</p>
                <p className="mt-1 font-semibold">{form.title || "Untitled"}</p>
                <p className="mt-1 line-clamp-3 text-sm text-muted">{form.description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {form.tags.slice(0, 4).map((t) => (
                    <span key={t} className="rounded-full border border-line px-2 py-0.5 font-mono text-[9px] text-dim">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </form>
      </div>
    </div>
  );
}
