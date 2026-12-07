import fsp from "node:fs/promises";
import path from "node:path";
import { getProject } from "@/lib/projects.ts";
import { ensureDir, storagePath } from "@/lib/storage.ts";
import { waveform } from "@/lib/media.ts";

export const dynamic = "force-dynamic";

const inflight = new Map<string, Promise<number[]>>();

/** Public: audio peaks for a published project's video, computed once and cached in storage/waves. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const p = /^[0-9a-f-]{36}$/i.test(id) ? getProject(id) : null;
  if (!p || p.status !== "published" || !p.video) return Response.json({ error: "Not found" }, { status: 404 });

  // keyed by the video file name, so a replaced video gets a fresh waveform
  // shortcut: old wave files are not deleted with their video; they are a few KB each, prune if storage ever matters
  const rel = `waves/${path.basename(p.video, path.extname(p.video))}.json`;
  let peaks: number[];
  try {
    peaks = JSON.parse(await fsp.readFile(storagePath(rel), "utf8"));
  } catch {
    let job = inflight.get(rel);
    if (!job) {
      const buckets = Math.min(400, Math.max(40, Math.round((p.duration ?? 30) * 2)));
      job = waveform(p.video, buckets).finally(() => inflight.delete(rel));
      inflight.set(rel, job);
    }
    try {
      peaks = await job;
    } catch (e) {
      console.error("[waveform]", e);
      return Response.json({ error: "Waveform unavailable" }, { status: 500 });
    }
    await ensureDir(rel);
    await fsp.writeFile(storagePath(rel), JSON.stringify(peaks)).catch(() => {});
  }
  return Response.json({ peaks }, { headers: { "Cache-Control": "public, max-age=86400" } });
}
