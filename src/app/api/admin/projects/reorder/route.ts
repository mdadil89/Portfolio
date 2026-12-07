import { requireAdmin } from "@/lib/auth.ts";
import { listProjects, reorderProjects } from "@/lib/projects.ts";

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { ids } = (await req.json().catch(() => ({}))) as { ids?: unknown };
  const known = new Set(listProjects().map((p) => p.id));
  if (!Array.isArray(ids) || ids.length !== known.size || !ids.every((i) => known.has(i)) || new Set(ids).size !== ids.length) {
    return Response.json({ error: "Project list changed — reload and try again." }, { status: 409 });
  }
  reorderProjects(ids as string[]);
  return Response.json({ ok: true });
}
