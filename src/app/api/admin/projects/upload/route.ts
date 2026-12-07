import { requireAdmin } from "@/lib/auth.ts";
import { createProject, deleteProject, validateProjectInput } from "@/lib/projects.ts";
import { queueProcessing } from "@/lib/media.ts";
import { errorResponse, receiveUpload } from "@/lib/upload.ts";

/** Upload a new video: raw file body, ?ext=mp4&title=... Creates a draft project and starts processing. */
export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  let id: string | null = null;
  try {
    const title = new URL(req.url).searchParams.get("title") || "Untitled project";
    const fields = validateProjectInput({ title, status: "draft" });
    id = createProject({ ...fields, title: fields.title! });
    const rel = await receiveUpload(req, "video", "originals");
    queueProcessing(id, rel);
    return Response.json({ id });
  } catch (e) {
    if (id) await deleteProject(id);
    return errorResponse(e);
  }
}
