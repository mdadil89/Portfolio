import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export const STORAGE_ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR || "storage");
export const MAX_VIDEO_BYTES = Number(process.env.MAX_UPLOAD_MB || 2048) * 1024 * 1024;
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

/** Resolve a storage-relative path; refuses anything that escapes the storage root. */
export function storagePath(rel: string) {
  const p = path.resolve(STORAGE_ROOT, rel);
  if (!p.startsWith(STORAGE_ROOT + path.sep)) throw new Error("Invalid storage path");
  return p;
}

export function newName(dir: string, ext: string) {
  return `${dir}/${crypto.randomUUID()}.${ext.replace(/^\./, "")}`;
}

export async function ensureDir(rel: string) {
  await fsp.mkdir(path.dirname(storagePath(rel)), { recursive: true });
}

/** Deletes a file that lives inside storage/. Files outside it (e.g. imported originals) are never touched. */
export async function removeStored(rel: string | null | undefined) {
  if (!rel) return;
  try {
    await fsp.rm(storagePath(rel), { force: true });
  } catch {
    /* already gone */
  }
}

export class TooLargeError extends Error {}

/** Stream a request body to storage/<rel>, aborting past maxBytes. Returns bytes written. */
export async function saveBody(body: ReadableStream<Uint8Array>, rel: string, maxBytes: number) {
  await ensureDir(rel);
  const dest = storagePath(rel);
  let written = 0;
  const limiter = async function* (src: AsyncIterable<Uint8Array>) {
    for await (const chunk of src) {
      written += chunk.length;
      if (written > maxBytes) throw new TooLargeError("File is too large");
      yield chunk;
    }
  };
  try {
    await pipeline(Readable.fromWeb(body as never), limiter, fs.createWriteStream(dest));
  } catch (e) {
    await fsp.rm(dest, { force: true });
    throw e;
  }
  return written;
}

export async function storageUsage() {
  let bytes = 0;
  let files = 0;
  async function walk(dir: string) {
    let entries: fs.Dirent[] = [];
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else {
        bytes += (await fsp.stat(p)).size;
        files++;
      }
    }
  }
  await walk(STORAGE_ROOT);
  let free: number | null = null;
  let total: number | null = null;
  try {
    await fsp.mkdir(STORAGE_ROOT, { recursive: true });
    const s = await fsp.statfs(STORAGE_ROOT);
    free = s.bavail * s.bsize;
    total = s.blocks * s.bsize;
  } catch {
    /* statfs unsupported */
  }
  return { bytes, files, free, total };
}

export const MIME: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
