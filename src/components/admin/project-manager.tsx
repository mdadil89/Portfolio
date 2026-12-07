"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  GripVertical,
  Loader2,
  Pencil,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { CATEGORIES, formatDuration, mediaUrl, type Project } from "@/lib/constants.ts";
import { api } from "./api";
import { ConfirmButton } from "./confirm";

export function ProjectManager({ initial }: { initial: Project[] }) {
  const [projects, setProjects] = useState(initial);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [preview, setPreview] = useState<Project | null>(null);
  const dragId = useRef<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const filtering = q.trim() !== "" || status !== "all" || category !== "all";
  const shown = useMemo(
    () =>
      projects.filter(
        (p) =>
          (status === "all" || p.status === status) &&
          (category === "all" || p.category === category) &&
          (!q.trim() || `${p.title} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [projects, q, status, category],
  );

  // refresh while something is processing
  const processing = projects.some((p) => p.mediaState === "processing");
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(async () => {
      const r = await api<{ projects: Project[] }>("/api/admin/projects").catch(() => null);
      if (r) setProjects(r.projects);
    }, 3000);
    return () => clearInterval(t);
  }, [processing]);

  const flash = (kind: "ok" | "error", text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 4000);
  };

  async function patch(p: Project, fields: Partial<Project>) {
    const prev = projects;
    setProjects((ps) => ps.map((x) => (x.id === p.id ? { ...x, ...fields } : x)));
    try {
      await api(`/api/admin/projects/${p.id}`, { method: "PATCH", json: fields });
    } catch (e) {
      setProjects(prev);
      flash("error", (e as Error).message);
    }
  }

  async function remove(p: Project) {
    try {
      await api(`/api/admin/projects/${p.id}`, { method: "DELETE" });
      setProjects((ps) => ps.filter((x) => x.id !== p.id));
      flash("ok", `Deleted “${p.title}”.`);
    } catch (e) {
      flash("error", (e as Error).message);
    }
  }

  async function saveOrder(next: Project[]) {
    const prev = projects;
    setProjects(next);
    try {
      await api("/api/admin/projects/reorder", { method: "POST", json: { ids: next.map((p) => p.id) } });
      flash("ok", "Order saved — the public site now shows this order.");
    } catch (e) {
      setProjects(prev);
      flash("error", (e as Error).message);
    }
  }

  function move(id: string, to: number) {
    const from = projects.findIndex((p) => p.id === id);
    if (from < 0 || to < 0 || to >= projects.length || from === to) return;
    const next = [...projects];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    void saveOrder(next);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Video management</p>
          <h1 className="display mt-2 text-5xl">Projects</h1>
        </div>
        <Link href="/admin/projects/new" className="btn-primary">
          <Upload className="size-4" /> Upload video
        </Link>
      </header>

      <div className="mt-8 flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search projects</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, description, tags…" className="field !pl-11" />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="field">
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-4 text-sm text-dim">
        {filtering
          ? "Clear the search and filters to reorder."
          : "Drag rows (or use the arrows) to set the order shown on the public site."}
      </p>

      {notice && (
        <p
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            notice.kind === "ok" ? "border-ok/30 bg-ok/10 text-ok" : "border-danger/40 bg-danger/10 text-danger"
          }`}
        >
          {notice.text}
        </p>
      )}

      <ul className="mt-6 space-y-2" aria-label="Projects">
        {shown.length === 0 && <li className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">No projects match.</li>}
        {shown.map((p) => {
          const index = projects.findIndex((x) => x.id === p.id);
          return (
            <li
              key={p.id}
              draggable={!filtering}
              onDragStart={(e) => {
                dragId.current = p.id;
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (!dragId.current) return;
                e.preventDefault();
                setDragOver(p.id);
              }}
              onDragLeave={() => setDragOver((d) => (d === p.id ? null : d))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                if (dragId.current) move(dragId.current, index);
                dragId.current = null;
              }}
              onDragEnd={() => {
                dragId.current = null;
                setDragOver(null);
              }}
              className={`flex flex-wrap items-center gap-3 rounded-2xl border bg-surface p-3 transition sm:flex-nowrap sm:gap-4 ${
                dragOver === p.id ? "border-amber" : "border-line"
              }`}
            >
              <span className={`hidden sm:block ${filtering ? "opacity-20" : "cursor-grab text-dim"}`} aria-hidden>
                <GripVertical className="size-5" />
              </span>
              <button
                type="button"
                onClick={() => p.video && setPreview(p)}
                className="relative h-20 w-[45px] shrink-0 overflow-hidden rounded-lg bg-surface-2"
                aria-label={`Preview ${p.title}`}
              >
                {p.poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(p.poster)!} alt="" className="h-full w-full object-cover" />
                )}
              </button>
              <div className="min-w-0 flex-1 basis-40">
                <Link href={`/admin/projects/${p.id}`} className="block truncate font-medium hover:text-amber">
                  {p.title}
                </Link>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-dim">
                  <span>{p.category}</span>
                  <span>{formatDuration(p.duration)}</span>
                  {p.mediaState === "processing" && (
                    <span className="flex items-center gap-1 text-amber">
                      <Loader2 className="size-3 animate-spin" /> processing
                    </span>
                  )}
                  {p.mediaError && (
                    <span className="flex items-center gap-1 text-danger" title={p.mediaError}>
                      <AlertTriangle className="size-3" /> {p.mediaState === "error" ? "failed" : "last replace failed"}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex w-full items-center justify-end gap-1 sm:w-auto sm:gap-2">
              <button
                type="button"
                onClick={() => patch(p, { status: p.status === "published" ? "draft" : "published" })}
                disabled={!p.video}
                className={`rounded-full px-3 py-1.5 font-mono text-[10px] tracking-wider uppercase transition disabled:opacity-40 ${
                  p.status === "published" ? "bg-ok/12 text-ok hover:bg-ok/20" : "bg-white/5 text-muted hover:bg-white/10"
                }`}
                aria-label={p.status === "published" ? `Unpublish ${p.title}` : `Publish ${p.title}`}
                title={p.status === "published" ? "Published — click to unpublish" : "Draft — click to publish"}
              >
                {p.status === "published" ? "Published" : "Draft"}
              </button>
              <button
                type="button"
                onClick={() => patch(p, { featured: !p.featured })}
                aria-pressed={p.featured}
                aria-label={p.featured ? `Remove ${p.title} from featured` : `Feature ${p.title}`}
                className={`grid size-9 place-items-center rounded-full transition ${p.featured ? "text-amber" : "text-dim hover:text-bone"}`}
              >
                <Star className={`size-4 ${p.featured ? "fill-current" : ""}`} />
              </button>
              <div className="hidden flex-col md:flex">
                <button
                  type="button"
                  disabled={filtering || index === 0}
                  onClick={() => move(p.id, index - 1)}
                  className="text-dim hover:text-bone disabled:opacity-20"
                  aria-label={`Move ${p.title} up`}
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  disabled={filtering || index === projects.length - 1}
                  onClick={() => move(p.id, index + 1)}
                  className="text-dim hover:text-bone disabled:opacity-20"
                  aria-label={`Move ${p.title} down`}
                >
                  <ArrowDown className="size-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPreview(p)}
                disabled={!p.video}
                className="hidden size-9 place-items-center rounded-full text-dim hover:text-bone disabled:opacity-30 sm:grid"
                aria-label={`Preview ${p.title}`}
              >
                <Eye className="size-4" />
              </button>
              <Link
                href={`/admin/projects/${p.id}`}
                className="grid size-9 place-items-center rounded-full text-dim hover:text-bone"
                aria-label={`Edit ${p.title}`}
              >
                <Pencil className="size-4" />
              </Link>
              <ConfirmButton
                title="Delete this project?"
                message={`“${p.title}” and its portfolio video files will be removed. Your original source files are not touched. This cannot be undone.`}
                onConfirm={() => remove(p)}
                className="grid size-9 place-items-center rounded-full text-dim hover:text-danger"
                ariaLabel={`Delete ${p.title}`}
              >
                <Trash2 className="size-4" />
              </ConfirmButton>
              </div>
            </li>
          );
        })}
      </ul>

      <PreviewDialog project={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

export function PreviewDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (project && !ref.current?.open) ref.current?.showModal();
    if (!project && ref.current?.open) ref.current.close();
  }, [project]);
  return (
    <dialog ref={ref} onClose={onClose} className="m-auto bg-transparent p-0" aria-label="Video preview">
      {project?.video && (
        <div className="relative">
          <video
            src={mediaUrl(project.video)!}
            poster={mediaUrl(project.poster) ?? undefined}
            controls
            autoPlay
            playsInline
            className="max-h-[88dvh] max-w-[92vw] rounded-2xl bg-black"
            style={{ aspectRatio: `${project.width ?? 9} / ${project.height ?? 16}` }}
          />
          <button type="button" onClick={onClose} className="glass absolute top-3 right-3 grid size-10 place-items-center rounded-full" aria-label="Close preview" autoFocus>
            <X className="size-4" />
          </button>
        </div>
      )}
    </dialog>
  );
}
