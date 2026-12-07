import { requireAdmin } from "@/lib/auth.ts";
import { deleteProject, getProject, updateProject, validateProjectInput } from "@/lib/projects.ts";
import { errorResponse } from "@/lib/upload.ts";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const p = getProject((await ctx.params).id);
  return p ? Response.json({ project: p }) : Response.json({ error: "Not found" }, { status: 404 });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await ctx.params;
  const p = getProject(id);
  if (!p) return Response.json({ error: "Not found" }, { status: 404 });
  try {
    const fields = validateProjectInput(await req.json());
    if (fields.status === "published" && !p.video) {
      return Response.json({ error: "This project has no processed video yet, so it cannot be published." }, { status: 400 });
    }
    updateProject(id, fields);
    return Response.json({ project: getProject(id) });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const ok = await deleteProject((await ctx.params).id);
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
