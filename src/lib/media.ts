import { spawn } from "node:child_process";
import fsp from "node:fs/promises";
import { db } from "./db.ts";
import { ensureDir, newName, removeStored, storagePath } from "./storage.ts";

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";

function run(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(/*turbopackIgnore: true*/ cmd, args, { windowsHide: true });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    p.on("error", (e) => reject(new Error(`${cmd} could not start: ${e.message}`)));
    p.on("close", (code) =>
      code === 0 ? resolve(out) : reject(new Error(`${cmd} failed: ${err.trim().split("\n").slice(-3).join(" ")}`)),
    );
  });
}

export type Probe = { duration: number; width: number; height: number; hasAudio: boolean };

export async function probe(file: string): Promise<Probe> {
  let json;
  try {
    json = JSON.parse(await run(FFPROBE, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]));
  } catch (e) {
    console.error("[probe]", e);
    throw new Error("The file could not be read as a video — it may be damaged or in an unsupported format.");
  }
  const v = json.streams?.find((s: { codec_type: string }) => s.codec_type === "video");
  if (!v) throw new Error("No video stream found – is this a video file?");
  const rotation = Math.abs(
    Number(v.side_data_list?.find((d: { rotation?: number }) => d.rotation !== undefined)?.rotation ?? v.tags?.rotate ?? 0),
  );
  const swap = rotation === 90 || rotation === 270;
  const duration = Number(json.format?.duration ?? v.duration);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("Could not read the video duration");
  return {
    duration,
    width: swap ? v.height : v.width,
    height: swap ? v.width : v.height,
    hasAudio: json.streams.some((s: { codec_type: string }) => s.codec_type === "audio"),
  };
}

/** Scale so the short side is at most `maxShort`, keeping even dimensions. */
export function fitDims(w: number, h: number, maxShort: number) {
  const k = Math.min(1, maxShort / Math.min(w, h));
  const even = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2);
  return { w: even(w), h: even(h) };
}

export async function makeWebVideo(src: string, dest: string, p: Probe) {
  const { w, h } = fitDims(p.width, p.height, 1080);
  await run(FFMPEG, [
    "-y", "-v", "error", "-i", src,
    "-map", "0:v:0", "-map", "0:a:0?",
    "-vf", `scale=${w}:${h}:flags=lanczos`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-maxrate", "6M", "-bufsize", "12M",
    "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "160k", "-ac", "2",
    "-movflags", "+faststart", dest,
  ]);
}

/** Short muted clip for hover previews. */
export async function makePreview(src: string, dest: string, p: Probe) {
  const start = Math.min(p.duration * 0.15, Math.max(0, p.duration - 6));
  const { w, h } = fitDims(p.width, p.height, 360);
  await run(FFMPEG, [
    "-y", "-v", "error", "-ss", start.toFixed(2), "-t", "6", "-i", src, "-an",
    "-vf", `scale=${w}:${h}`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest,
  ]);
}

/** Poster frame (or any image) as a 720px-wide-max JPEG. */
export async function makePoster(src: string, dest: string, at: number | null) {
  const args = ["-y", "-v", "error"];
  if (at !== null) args.push("-ss", Math.max(0, at).toFixed(2));
  args.push("-i", src, "-frames:v", "1", "-vf", "scale='min(720,iw)':-2", "-q:v", "3", dest);
  await run(FFMPEG, args);
}

// ---------------------------------------------------------------- processing queue
// shortcut: in-process FIFO (one ffmpeg job at a time); move to a worker/queue service if you run several app instances.
declare global {
  var __mediaQueue: Promise<void> | undefined;
}
export function enqueue(job: () => Promise<void>) {
  const chain = (globalThis.__mediaQueue ?? Promise.resolve()).then(job).catch((e) => console.error("[media]", e));
  globalThis.__mediaQueue = chain;
  return chain;
}

type Row = { video: string | null; preview: string | null; poster: string | null; original: string | null };

/**
 * Build web video, hover preview and poster for a project from `srcAbs`.
 * Old media is swapped out only after the new files are ready, so a failed replacement keeps the live video.
 */
export async function processProject(
  id: string,
  srcAbs: string,
  opts: { original?: string | null; source?: string | null; posterAt?: number | null } = {},
) {
  const d = db();
  d.prepare("UPDATE projects SET media_state='processing', media_error=NULL, pending=? WHERE id=?").run(opts.original ?? null, id);
  const out = { video: newName("videos", "mp4"), preview: newName("previews", "mp4"), poster: newName("posters", "jpg") };
  try {
    const p = await probe(srcAbs);
    for (const rel of Object.values(out)) await ensureDir(rel);
    await makeWebVideo(srcAbs, storagePath(out.video), p);
    await makePreview(srcAbs, storagePath(out.preview), p);
    await makePoster(srcAbs, storagePath(out.poster), opts.posterAt ?? Math.min(1.5, p.duration / 3));
    const size = (await fsp.stat(storagePath(out.video))).size;
    const old = d.prepare("SELECT video, preview, poster, original FROM projects WHERE id=?").get(id) as Row | undefined;
    if (!old) {
      // project was deleted while processing
      for (const rel of Object.values(out)) await removeStored(rel);
      await removeStored(opts.original);
      return;
    }
    d.prepare(
      `UPDATE projects SET video=?, preview=?, poster=?, duration=?, width=?, height=?, size=?,
       original=?, source=?, pending=NULL, media_state='ready', media_error=NULL, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,
    ).run(out.video, out.preview, out.poster, p.duration, p.width, p.height, size, opts.original ?? null, opts.source ?? null, id);
    for (const rel of [old.video, old.preview, old.poster]) await removeStored(rel);
    if (old.original && old.original !== opts.original) await removeStored(old.original);
  } catch (e) {
    for (const rel of Object.values(out)) await removeStored(rel);
    const msg = e instanceof Error ? e.message : String(e);
    const hasLive = d.prepare("SELECT video FROM projects WHERE id=?").get(id) as { video: string | null } | undefined;
    d.prepare("UPDATE projects SET media_state=?, media_error=?, pending=NULL WHERE id=?").run(hasLive?.video ? "ready" : "error", msg, id);
    // the new upload failed; drop it unless it is the one the live video came from
    const cur = d.prepare("SELECT original FROM projects WHERE id=?").get(id) as { original: string | null } | undefined;
    if (opts.original && cur?.original !== opts.original) await removeStored(opts.original);
    throw e;
  }
}

/** Re-queue jobs interrupted by a restart (uploads keep their file in storage/ until processed). */
export function resumeInterrupted() {
  const rows = db()
    .prepare("SELECT id, pending, video FROM projects WHERE media_state='processing'")
    .all() as { id: string; pending: string | null; video: string | null }[];
  for (const r of rows) {
    if (r.pending) enqueue(() => processProject(r.id, storagePath(r.pending!), { original: r.pending }));
    else
      db()
        .prepare("UPDATE projects SET media_state=?, media_error='Processing was interrupted – upload the video again.' WHERE id=?")
        .run(r.video ? "ready" : "error", r.id);
  }
}

/** Mark a stored upload as pending and queue it; the state is persisted first so a restart can resume it. */
export function queueProcessing(id: string, original: string) {
  db()
    .prepare("UPDATE projects SET media_state='processing', media_error=NULL, pending=? WHERE id=?")
    .run(original, id);
  void enqueue(() => processProject(id, storagePath(original), { original }));
}

/** Peak level (0–1) of 16-bit mono PCM in `buckets` equal slices. */
export function peaksFrom(pcm: Int16Array, buckets: number): number[] {
  const out: number[] = [];
  const step = pcm.length / buckets;
  for (let b = 0; b < buckets; b++) {
    let max = 0;
    for (let i = Math.floor(b * step), end = Math.floor((b + 1) * step); i < end; i++) {
      const v = Math.abs(pcm[i]);
      if (v > max) max = v;
    }
    out.push(max / 32768);
  }
  const top = Math.max(...out, 1e-6);
  return out.map((v) => Math.round((v / top) * 100) / 100); // normalised, 2 decimals keeps the JSON small
}

/** Audio waveform of a stored video, or [] when it has no audio. */
export function waveform(rel: string, buckets: number): Promise<number[]> {
  return new Promise((resolve, reject) => {
    const p = spawn(/*turbopackIgnore: true*/ FFMPEG, ["-v", "error", "-i", storagePath(rel), "-vn", "-ac", "1", "-ar", "2000", "-f", "s16le", "-"], {
      windowsHide: true,
    });
    const chunks: Buffer[] = [];
    p.stdout.on("data", (d: Buffer) => chunks.push(d));
    p.stderr.resume();
    p.on("error", reject);
    p.on("close", (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg waveform failed (${code})`));
      const buf = Buffer.concat(chunks);
      if (buf.length < 4) return resolve([]);
      const pcm = new Int16Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 2));
      resolve(peaksFrom(pcm, buckets));
    });
  });
}
