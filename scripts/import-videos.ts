// Import the curated videos listed in scripts/import-manifest.json.
// Source files are only READ: optimized copies, previews and posters are written to storage/.
// Safe to re-run: a source that was already imported is skipped.
//   npm run import:videos               import projects (+ build the showreel if none is set)
//   npm run import:videos -- --showreel rebuild the showreel only
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { db } from "../src/lib/db.ts";
import { createProject, validateProjectInput } from "../src/lib/projects.ts";
import { makePoster, processProject } from "../src/lib/media.ts";
import { ensureDir, newName, removeStored, storagePath } from "../src/lib/storage.ts";
import { getSettings, saveSettings } from "../src/lib/settings.ts";

type Entry = {
  file: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  featured: boolean;
  status: "published" | "draft";
  posterAt?: number;
  reel?: [number, number]; // [start, seconds] used in the generated showreel
};

const manifest = JSON.parse(fs.readFileSync(new URL("./import-manifest.json", import.meta.url), "utf8")) as {
  sourceRoot: string;
  projects: Entry[];
};
const root = process.env.IMPORT_SOURCE_ROOT || manifest.sourceRoot;
const onlyShowreel = process.argv.includes("--showreel");

if (!onlyShowreel) {
  // manifest is newest-first; createProject puts each new project on top, so insert in reverse
  for (const e of [...manifest.projects].reverse()) {
    const src = path.resolve(root, e.file);
    if (!fs.existsSync(src)) {
      console.warn(`! missing source, skipped: ${src}`);
      continue;
    }
    if (db().prepare("SELECT 1 FROM projects WHERE source=?").get(src)) {
      console.log(`= already imported: ${e.title}`);
      continue;
    }
    const fields = validateProjectInput({ ...e, status: "draft" });
    const id = createProject({ ...fields, title: fields.title! });
    process.stdout.write(`+ ${e.title} … `);
    const t = Date.now();
    await processProject(id, src, { source: src, posterAt: e.posterAt ?? null });
    if (e.status === "published") db().prepare("UPDATE projects SET status='published' WHERE id=?").run(id);
    console.log(`done in ${((Date.now() - t) / 1000).toFixed(0)}s`);
  }
}

// Showreel: a muted montage of short moments from the imported work.
const settings = getSettings();
if (onlyShowreel || !settings.showreel) {
  const clips = manifest.projects
    .filter((e) => e.reel && e.status === "published")
    .map((e) => ({ src: path.resolve(root, e.file), start: e.reel![0], len: e.reel![1] }))
    .filter((c) => fs.existsSync(c.src));
  if (clips.length) {
    const video = newName("site", "mp4");
    const poster = newName("site", "jpg");
    await ensureDir(video);
    const args = ["-y", "-v", "error"];
    for (const c of clips) args.push("-ss", String(c.start), "-t", String(c.len), "-i", c.src);
    const parts = clips.map(
      (_, i) => `[${i}:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,fps=30,format=yuv420p[v${i}]`,
    );
    const filter = `${parts.join(";")};${clips.map((_, i) => `[v${i}]`).join("")}concat=n=${clips.length}:v=1:a=0[out]`;
    args.push("-filter_complex", filter, "-map", "[out]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "23",
      "-movflags", "+faststart", storagePath(video));
    const r = spawnSync(process.env.FFMPEG_PATH || "ffmpeg", args, { stdio: "inherit", windowsHide: true });
    if (r.status === 0) {
      await makePoster(storagePath(video), storagePath(poster), 0.5);
      const old = [settings.showreel, settings.showreelPoster];
      saveSettings({ ...getSettings(), showreel: video, showreelPoster: poster });
      for (const o of old) await removeStored(o);
      console.log(`+ showreel built from ${clips.length} clips`);
    } else console.warn("! showreel build failed");
  }
}
