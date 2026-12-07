"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Film, Loader2, Upload } from "lucide-react";
import { CATEGORIES, VIDEO_EXTENSIONS, formatBytes } from "@/lib/constants.ts";
import { api, extOf, uploadFile } from "./api";
import { TagsInput } from "./tags-input";

export function Uploader({ maxBytes }: { maxBytes: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!VIDEO_EXTENSIONS.includes(extOf(f.name))) return setError(`Unsupported file type. Use ${VIDEO_EXTENSIONS.join(", ").toUpperCase()}.`);
    if (f.size > maxBytes) return setError(`File is too large (max ${formatBytes(maxBytes)}).`);
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 120));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Choose a video first.");
    setError(null);
    setProgress(0);
    try {
      const qs = new URLSearchParams({ ext: extOf(file.name), title: title || "Untitled project" });
      const { id } = await uploadFile<{ id: string }>(`/api/admin/projects/upload?${qs}`, file, "POST", setProgress);
      await api(`/api/admin/projects/${id}`, { method: "PATCH", json: { category, description, tags } });
      router.push(`/admin/projects/${id}?uploaded=1`);
    } catch (err) {
      setError((err as Error).message);
      setProgress(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">New project</p>
      <h1 className="display mt-2 text-5xl">Upload video</h1>
      <p className="mt-3 text-sm text-muted">
        The original is kept; an optimized web copy, a hover preview and a thumbnail are generated automatically. New uploads start as
        drafts.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition ${
            drag ? "border-amber bg-amber/5" : "border-line-strong bg-surface"
          }`}
        >
          {file ? (
            <>
              <Film className="size-10 text-amber" />
              <p className="mt-4 font-medium">{file.name}</p>
              <p className="font-mono text-xs text-dim">{formatBytes(file.size)}</p>
            </>
          ) : (
            <>
              <Upload className="size-10 text-dim" />
              <p className="mt-4 font-medium">Drop a video here</p>
              <p className="text-sm text-muted">
                MP4, WebM, MOV, M4V or MKV · up to {formatBytes(maxBytes)}
              </p>
            </>
          )}
          <button type="button" className="btn-ghost mt-5 !py-2" onClick={() => input.current?.click()} disabled={progress !== null}>
            {file ? "Choose another file" : "Browse files"}
          </button>
          <input
            ref={input}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-matroska,.mkv,.mov,.m4v"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0])}
            aria-label="Video file"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="eyebrow mb-2 block !text-[10px]">Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required className="field" />
          </label>
          <label className="block">
            <span className="eyebrow mb-2 block !text-[10px]">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="eyebrow mb-2 block !text-[10px]">Description</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} className="field" />
        </label>
        <div>
          <label htmlFor="tags" className="eyebrow mb-2 block !text-[10px]">
            Techniques / tags
          </label>
          <TagsInput id="tags" value={tags} onChange={setTags} />
        </div>

        {progress !== null && (
          <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
            <div className="flex justify-between font-mono text-xs text-muted">
              <span>{progress < 100 ? "Uploading…" : "Upload complete — starting processing…"}</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-amber transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button className="btn-primary" disabled={!file || progress !== null}>
          {progress !== null ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          Upload & process
        </button>
      </form>
    </div>
  );
}
