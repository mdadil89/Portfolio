import { requireAdmin } from "@/lib/auth.ts";
import { getSettings, saveSettings } from "@/lib/settings.ts";
import { enqueue, makePoster, makeWebVideo, probe } from "@/lib/media.ts";
import { ValidationError } from "@/lib/projects.ts";
import { ensureDir, newName, removeStored, storagePath } from "@/lib/storage.ts";
import { errorResponse, receiveUpload } from "@/lib/upload.ts";

const KINDS = ["logo", "profileImage", "showreel"] as const;
type Kind = (typeof KINDS)[number];

function kindOf(req: Request): Kind {
  const k = new URL(req.url).searchParams.get("kind") as Kind;
  if (!KINDS.includes(k)) throw new ValidationError("Unknown asset.");
  return k;
}

/** Upload the logo, profile image or showreel (raw body, ?kind=...&ext=...). */
export async function PUT(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  let tmp: string | null = null;
  try {
    const kind = kindOf(req);
    tmp = await receiveUpload(req, kind === "showreel" ? "video" : "image", "tmp");
    const src = storagePath(tmp);
    const s = getSettings();
    if (kind === "showreel") {
      const video = newName("site", "mp4");
      const poster = newName("site", "jpg");
      await ensureDir(video);
      let failed = false;
      await enqueue(async () => {
        try {
          const p = await probe(src);
          await makeWebVideo(src, storagePath(video), p);
          await makePoster(src, storagePath(poster), Math.min(1, p.duration / 4));
        } catch (e) {
          failed = true;
          console.error("[showreel]", e);
        }
      });
      if (failed) {
        await removeStored(video);
        await removeStored(poster);
        throw new ValidationError("That video could not be processed.");
      }
      const old = [s.showreel, s.showreelPoster];
      saveSettings({ ...getSettings(), showreel: video, showreelPoster: poster });
      for (const o of old) await removeStored(o);
    } else {
      // logos keep transparency as PNG; photos become JPEG
      const isLogo = kind === "logo";
      const rel = newName("site", isLogo ? "png" : "jpg");
      await ensureDir(rel);
      const { spawnSync } = await import("node:child_process");
      const r = spawnSync(/*turbopackIgnore: true*/ process.env.FFMPEG_PATH || "ffmpeg", [
        "-y", "-v", "error", "-i", src, "-frames:v", "1",
        "-vf", `scale='min(${isLogo ? 512 : 1000},iw)':-2`, ...(isLogo ? [] : ["-q:v", "3"]), storagePath(rel),
      ], { windowsHide: true });
      if (r.status !== 0) throw new ValidationError("That file is not a readable image.");
      const old = s[kind];
      saveSettings({ ...getSettings(), [kind]: rel });
      await removeStored(old);
    }
    return Response.json({ settings: getSettings() });
  } catch (e) {
    return errorResponse(e);
  } finally {
    await removeStored(tmp);
  }
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    const kind = kindOf(req);
    const s = getSettings();
    const old = kind === "showreel" ? [s.showreel, s.showreelPoster] : [s[kind]];
    saveSettings(kind === "showreel" ? { ...s, showreel: null, showreelPoster: null } : { ...s, [kind]: null });
    for (const o of old) await removeStored(o);
    return Response.json({ settings: getSettings() });
  } catch (e) {
    return errorResponse(e);
  }
}
