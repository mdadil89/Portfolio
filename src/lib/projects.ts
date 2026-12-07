import crypto from "node:crypto";
import { db, tx } from "./db.ts";
import { removeStored } from "./storage.ts";
import { CATEGORIES, type Category, type MediaState, type Project, type ProjectStatus } from "./constants.ts";

type Row = Record<string, unknown>;

function toProject(r: Row): Project {
  return {
    id: r.id as string,
    title: r.title as string,
    description: r.description as string,
    category: r.category as Category,
    tags: JSON.parse((r.tags as string) || "[]"),
    featured: !!r.featured,
    status: r.status as ProjectStatus,
    position: r.position as number,
    duration: (r.duration as number) ?? null,
    width: (r.width as number) ?? null,
    height: (r.height as number) ?? null,
    video: (r.video as string) ?? null,
    preview: (r.preview as string) ?? null,
    poster: (r.poster as string) ?? null,
    size: (r.size as number) ?? 0,
    mediaState: r.media_state as MediaState,
    mediaError: (r.media_error as string) ?? null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

export function listProjects(): Project[] {
  return (db().prepare("SELECT * FROM projects ORDER BY position, created_at DESC").all() as Row[]).map(toProject);
}

/** What the public site shows: published and playable. */
export function listPublished(): Project[] {
  return (
    db()
      .prepare("SELECT * FROM projects WHERE status='published' AND video IS NOT NULL ORDER BY position, created_at DESC")
      .all() as Row[]
  ).map(toProject);
}

export function getProject(id: string): Project | null {
  const r = db().prepare("SELECT * FROM projects WHERE id=?").get(id) as Row | undefined;
  return r ? toProject(r) : null;
}

/** Published project whose id starts with the 8-char short id from its URL. */
export function getPublishedByShortId(shortId: string): Project | null {
  const r = db()
    .prepare("SELECT * FROM projects WHERE status='published' AND video IS NOT NULL AND substr(id, 1, 8) = ?")
    .get(shortId) as Row | undefined;
  return r ? toProject(r) : null;
}

export function getProjectFiles(id: string) {
  return db().prepare("SELECT video, preview, poster, original, pending FROM projects WHERE id=?").get(id) as
    | { video: string | null; preview: string | null; poster: string | null; original: string | null; pending: string | null }
    | undefined;
}

export type ProjectInput = {
  title?: unknown;
  description?: unknown;
  category?: unknown;
  tags?: unknown;
  featured?: unknown;
  status?: unknown;
};

export class ValidationError extends Error {}

/** Validate and normalise editable fields. Only keys present in the input are returned. */
export function validateProjectInput(input: ProjectInput) {
  const out: { title?: string; description?: string; category?: Category; tags?: string[]; featured?: boolean; status?: ProjectStatus } = {};
  if (input.title !== undefined) {
    const t = String(input.title).trim();
    if (!t || t.length > 120) throw new ValidationError("Title is required (max 120 characters).");
    out.title = t;
  }
  if (input.description !== undefined) {
    const d = String(input.description).trim();
    if (d.length > 1000) throw new ValidationError("Description is too long (max 1000 characters).");
    out.description = d;
  }
  if (input.category !== undefined) {
    if (!CATEGORIES.includes(input.category as Category)) throw new ValidationError("Unknown category.");
    out.category = input.category as Category;
  }
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) throw new ValidationError("Tags must be a list.");
    const tags = [...new Set(input.tags.map((t) => String(t).trim()).filter(Boolean))];
    if (tags.length > 12 || tags.some((t) => t.length > 32)) throw new ValidationError("Up to 12 tags, 32 characters each.");
    out.tags = tags;
  }
  if (input.featured !== undefined) out.featured = input.featured === true;
  if (input.status !== undefined) {
    if (input.status !== "published" && input.status !== "draft") throw new ValidationError("Unknown status.");
    out.status = input.status;
  }
  return out;
}

export function createProject(fields: ReturnType<typeof validateProjectInput> & { title: string }) {
  const id = crypto.randomUUID();
  const top = db().prepare("SELECT COALESCE(MIN(position), 1) - 1 AS p FROM projects").get() as { p: number };
  db()
    .prepare(
      "INSERT INTO projects (id, title, description, category, tags, featured, status, position) VALUES (?,?,?,?,?,?,?,?)",
    )
    .run(
      id,
      fields.title,
      fields.description ?? "",
      fields.category ?? "Other Projects",
      JSON.stringify(fields.tags ?? []),
      fields.featured ? 1 : 0,
      fields.status ?? "draft",
      top.p,
    );
  return id;
}

export function updateProject(id: string, fields: ReturnType<typeof validateProjectInput>) {
  const sets: string[] = [];
  const vals: (string | number)[] = [];
  for (const [k, v] of Object.entries(fields)) {
    sets.push(`${k}=?`);
    vals.push(k === "tags" ? JSON.stringify(v) : typeof v === "boolean" ? Number(v) : (v as string));
  }
  if (!sets.length) return;
  sets.push("updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')");
  db().prepare(`UPDATE projects SET ${sets.join(", ")} WHERE id=?`).run(...vals, id);
}

export function setPoster(id: string, rel: string) {
  const old = db().prepare("SELECT poster FROM projects WHERE id=?").get(id) as { poster: string | null } | undefined;
  db().prepare("UPDATE projects SET poster=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(rel, id);
  return old?.poster ?? null;
}

export async function deleteProject(id: string) {
  const f = getProjectFiles(id);
  if (!f) return false;
  db().prepare("DELETE FROM projects WHERE id=?").run(id);
  // only files inside storage/ are removed; imported source videos are never touched
  for (const rel of [f.video, f.preview, f.poster, f.original, f.pending]) await removeStored(rel);
  return true;
}

export function reorderProjects(ids: string[]) {
  tx(() => {
    const st = db().prepare("UPDATE projects SET position=? WHERE id=?");
    ids.forEach((id, i) => st.run(i, id));
  });
}

export function projectStats() {
  return db()
    .prepare(
      `SELECT COUNT(*) AS total,
        SUM(status='published') AS published,
        SUM(status='draft') AS drafts,
        SUM(featured=1) AS featured,
        SUM(media_state='processing') AS processing,
        SUM(media_state='error') AS failed,
        COALESCE(SUM(size),0) AS videoBytes
       FROM projects`,
    )
    .get() as Record<string, number>;
}
