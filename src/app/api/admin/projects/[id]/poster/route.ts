import { requireAdmin } from "@/lib/auth.ts";
import { ValidationError, getProject, setPoster } from "@/lib/projects.ts";
import { makePoster } from "@/lib/media.ts";
import { ensureDir, newName, removeStored, storagePath } from "@/lib/storage.ts";
import { errorResponse, receiveUpload } from "@/lib/upload.ts";

type Ctx = { params: Promise<{ id: string }> };

/** Upload a custom thumbnail image (re-encoded to JPEG, which also strips anything that is not an image). */
export async function PUT(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await ctx.params;
  if (!getProject(id)) return Response.json({ error: "Not found" }, { status: 404 });
  let tmp: string | null = null;
  try {
    tmp = await receiveUpload(req, "image", "tmp");
    const rel = newName("posters", "jpg");
    await ensureDir(rel);
    await makePoster(storagePath(tmp), storagePath(rel), null).catch(() => {
      throw new ValidationError("That file is not a readable image.");
    });
    await removeStored(setPoster(id, rel));
    return Response.json({ project: getProject(id) });
  } catch (e) {
    return errorResponse(e);
  } finally {
    await removeStored(tmp);
  }
}

/** Use a frame of the current video as the thumbnail: body { at: seconds }. */
export async function POST(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await ctx.params;
  const p = getProject(id);
  if (!p?.video) return Response.json({ error: "No processed video to take a frame from." }, { status: 400 });
  const { at } = (await req.json().catch(() => ({}))) as { at?: unknown };
  const t = Number(at);
  if (!Number.isFinite(t) || t < 0 || t > (p.duration ?? 0)) return Response.json({ error: "Pick a time inside the video." }, { status: 400 });
  try {
    const rel = newName("posters", "jpg");
    await ensureDir(rel);
    await makePoster(storagePath(p.video), storagePath(rel), t);
    await removeStored(setPoster(id, rel));
    return Response.json({ project: getProject(id) });
  } catch (e) {
    return errorResponse(e);
  }
}
