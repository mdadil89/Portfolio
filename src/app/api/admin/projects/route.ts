import { requireAdmin } from "@/lib/auth.ts";
import { listProjects } from "@/lib/projects.ts";

export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  return Response.json({ projects: listProjects() });
}
