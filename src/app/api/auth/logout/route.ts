import { cookies } from "next/headers";
import { SESSION_COOKIE, destroySession, json, sameOrigin } from "@/lib/auth.ts";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Cross-site request blocked." }, 403);
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) destroySession(token);
  jar.delete(SESSION_COOKIE);
  return json({ ok: true });
}
