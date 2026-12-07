import { db } from "@/lib/db.ts";
import { json, sameOrigin } from "@/lib/auth.ts";
import { clientIp, rateLimit } from "@/lib/rate-limit.ts";

const KINDS = ["Project inquiry", "Collaboration", "Business inquiry", "Other"];

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Cross-site request blocked." }, 403);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (b.website) return json({ ok: true }); // honeypot field filled in: silently drop bots
  const wait = rateLimit(`contact:${clientIp(req)}`, 5, 60 * 60_000);
  if (wait) return json({ error: "Too many messages from this connection. Please try again later." }, 429);
  const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = s(b.name), email = s(b.email), body = s(b.message), budget = s(b.budget);
  const kind = KINDS.includes(s(b.kind)) ? s(b.kind) : "Other";
  if (!name || name.length > 100) return json({ error: "Please enter your name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json({ error: "Please enter a valid email." }, 400);
  if (body.length < 10 || body.length > 5000) return json({ error: "Message should be 10–5000 characters." }, 400);
  if (budget.length > 60) return json({ error: "Budget is too long." }, 400);
  db().prepare("INSERT INTO messages (name, email, kind, budget, body) VALUES (?,?,?,?,?)").run(name, email, kind, budget, body);
  return json({ ok: true });
}
