import { checkLogin, createSession, json, sameOrigin, sessionCookie } from "@/lib/auth.ts";
import { clientIp, rateLimit } from "@/lib/rate-limit.ts";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Cross-site request blocked." }, 403);
  const wait = rateLimit(`login:${clientIp(req)}`, 8, 15 * 60_000);
  if (wait) return json({ error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.` }, 429);
  const body = (await req.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 200) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  const id = email && password ? checkLogin(email, password) : null;
  if (!id) return json({ error: "Incorrect email or password." }, 401);
  const s = createSession(id);
  (await cookies()).set(sessionCookie(s.token, s.expires));
  return json({ ok: true });
}
