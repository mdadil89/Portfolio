import { requireAdmin } from "@/lib/auth.ts";
import { getProject } from "@/lib/projects.ts";
import { queueProcessing } from "@/lib/media.ts";
import { errorResponse, receiveUpload } from "@/lib/upload.ts";

/** Replace a project's video. Title, description, tags, status and position are kept. */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await ctx.params;
  if (!getProject(id)) return Response.json({ error: "Not found" }, { status: 404 });
  try {
    const rel = await receiveUpload(req, "video", "originals");
    queueProcessing(id, rel);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
