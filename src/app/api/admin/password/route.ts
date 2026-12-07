import { db } from "@/lib/db.ts";
import { endOtherSessions, hashPassword, passwordProblem, requireAdmin, verifyPassword } from "@/lib/auth.ts";
import { clientIp, rateLimit } from "@/lib/rate-limit.ts";

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  if (rateLimit(`pw:${clientIp(req)}`, 10, 15 * 60_000)) return Response.json({ error: "Too many attempts." }, { status: 429 });
  const { current, next } = (await req.json().catch(() => ({}))) as { current?: unknown; next?: unknown };
  const row = db().prepare("SELECT password_hash FROM admins WHERE id=?").get(admin.id) as { password_hash: string };
  if (typeof current !== "string" || !verifyPassword(current, row.password_hash)) {
    return Response.json({ error: "Current password is incorrect." }, { status: 400 });
  }
  const problem = typeof next === "string" ? passwordProblem(next) : "Enter a new password.";
  if (problem) return Response.json({ error: problem }, { status: 400 });
  db().prepare("UPDATE admins SET password_hash=? WHERE id=?").run(hashPassword(next as string), admin.id);
  await endOtherSessions(admin.id);
  return Response.json({ ok: true });
}
