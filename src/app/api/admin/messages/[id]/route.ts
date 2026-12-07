import { requireAdmin } from "@/lib/auth.ts";
import { db } from "@/lib/db.ts";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { read } = (await req.json().catch(() => ({}))) as { read?: unknown };
  db().prepare("UPDATE messages SET read=? WHERE id=?").run(read === false ? 0 : 1, Number((await ctx.params).id));
  return Response.json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  db().prepare("DELETE FROM messages WHERE id=?").run(Number((await ctx.params).id));
  return Response.json({ ok: true });
}
