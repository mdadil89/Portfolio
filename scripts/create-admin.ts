// Create the admin account, or reset its password.
//   npm run admin:create -- you@example.com            (prompts for a password)
//   ADMIN_PASSWORD=... npm run admin:create -- you@example.com
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { db } from "../src/lib/db.ts";
import { hashPassword, passwordProblem } from "../src/lib/password.ts";

const email = (process.argv[2] ?? "").trim();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin:create -- <email>");
  process.exit(1);
}

let password = process.env.ADMIN_PASSWORD ?? "";
let generated = false;
if (!password && process.stdin.isTTY) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  password = (await rl.question("Password (leave empty to generate one): ")).trim();
  rl.close();
}
if (!password) {
  password = crypto.randomBytes(12).toString("base64url");
  generated = true;
}
const problem = passwordProblem(password);
if (problem) {
  console.error(problem);
  process.exit(1);
}

const hash = hashPassword(password);
const existing = db().prepare("SELECT id FROM admins WHERE email=?").get(email) as { id: number } | undefined;
if (existing) {
  db().prepare("UPDATE admins SET password_hash=? WHERE id=?").run(hash, existing.id);
  db().prepare("DELETE FROM sessions WHERE admin_id=?").run(existing.id);
  console.log(`Password reset for ${email}. Existing sessions were signed out.`);
} else {
  db().prepare("INSERT INTO admins (email, password_hash) VALUES (?, ?)").run(email, hash);
  console.log(`Admin ${email} created.`);
}
if (generated) {
  console.log(`Generated password: ${password}`);
  console.log("Store it in your password manager, then change it under Admin → Account.");
}
