import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db.ts";
import { hashPassword, verifyPassword } from "./password.ts";

export { hashPassword, verifyPassword, passwordProblem } from "./password.ts";

export const SESSION_COOKIE = "admin_session";
const SESSION_DAYS = 14;

const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString("hex"));
const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export function checkLogin(email: string, password: string) {
  const a = db().prepare("SELECT id, password_hash FROM admins WHERE email=?").get(email) as
    | { id: number; password_hash: string }
    | undefined;
  // always run scrypt so response time does not reveal whether the email exists
  const ok = verifyPassword(password, a?.password_hash ?? DUMMY_HASH);
  return ok && a ? a.id : null;
}

export function createSession(adminId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = Date.now() + SESSION_DAYS * 864e5;
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?,?,?)").run(sha(token), adminId, expires);
  return { token, expires: new Date(expires) };
}

export function destroySession(token: string) {
  db().prepare("DELETE FROM sessions WHERE token_hash=?").run(sha(token));
}

/** After a password change: sign out every session except the current one. */
export async function endOtherSessions(adminId: number) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  db().prepare("DELETE FROM sessions WHERE admin_id=? AND token_hash<>?").run(adminId, sha(token));
}

export type Admin = { id: number; email: string };

export async function currentAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare(
      "SELECT a.id, a.email FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash=? AND s.expires_at > ?",
    )
    .get(sha(token), Date.now()) as Admin | undefined;
  return row ?? null;
}

export function sessionCookie(token: string, expires: Date) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    expires,
  };
}

/** Same-origin check for state-changing requests (CSRF defence on top of SameSite=strict cookies). */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** For admin pages: every page checks the session itself (layouts are not re-run on client navigation). */
export async function requireAdminPage(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });

/** Guard for admin API routes. Returns the admin, or a Response to send back. */
export async function requireAdmin(req: Request): Promise<Admin | Response> {
  if (req.method !== "GET" && !sameOrigin(req)) return json({ error: "Cross-site request blocked." }, 403);
  const admin = await currentAdmin();
  return admin ?? json({ error: "Please sign in again." }, 401);
}
