// Run with: npm test   (node --test, no extra test framework)
import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, passwordProblem, verifyPassword } from "./password.ts";
import { rateLimit } from "./rate-limit.ts";
import { fitDims } from "./media.ts";
import { ValidationError, validateProjectInput } from "./projects.ts";
import { DEFAULT_SETTINGS, validateSettings } from "./settings.ts";
import { storagePath } from "./storage.ts";
import { formatDuration } from "./constants.ts";

test("password hashing round-trips and rejects wrong passwords", () => {
  const h = hashPassword("correct horse battery");
  assert.ok(h.startsWith("scrypt$"));
  assert.equal(verifyPassword("correct horse battery", h), true);
  assert.equal(verifyPassword("wrong", h), false);
  assert.equal(verifyPassword("x", "garbage"), false);
  assert.notEqual(hashPassword("same"), hashPassword("same")); // salted
  assert.ok(passwordProblem("short"));
  assert.equal(passwordProblem("long enough pw"), null);
});

test("rate limiter blocks after the limit and resets after the window", () => {
  const k = `t-${Math.random()}`;
  assert.equal(rateLimit(k, 2, 1000, 0), 0);
  assert.equal(rateLimit(k, 2, 1000, 1), 0);
  assert.ok(rateLimit(k, 2, 1000, 2) > 0);
  assert.equal(rateLimit(k, 2, 1000, 1001), 0);
});

test("fitDims caps the short side and keeps even sizes", () => {
  assert.deepEqual(fitDims(1080, 1920, 1080), { w: 1080, h: 1920 });
  assert.deepEqual(fitDims(2160, 3840, 1080), { w: 1080, h: 1920 });
  assert.deepEqual(fitDims(3840, 2160, 1080), { w: 1920, h: 1080 });
  assert.deepEqual(fitDims(1080, 1920, 360), { w: 360, h: 640 });
  assert.deepEqual(fitDims(721, 1281, 1080), { w: 722, h: 1282 });
});

test("project validation normalises and rejects bad input", () => {
  assert.deepEqual(validateProjectInput({ title: "  Hi  ", tags: ["a", " a", "b", ""], featured: true }), {
    title: "Hi",
    tags: ["a", "b"],
    featured: true,
  });
  assert.throws(() => validateProjectInput({ title: "" }), ValidationError);
  assert.throws(() => validateProjectInput({ category: "Nope" }), ValidationError);
  assert.throws(() => validateProjectInput({ status: "hidden" }), ValidationError);
  assert.throws(() => validateProjectInput({ tags: "x" }), ValidationError);
  // unknown keys never reach the SQL column list
  assert.deepEqual(validateProjectInput({ ["position; DROP TABLE projects" as "title"]: 1 } as never), {});
});

test("settings validation blocks unsafe links and keeps media fields", () => {
  const base = { ...DEFAULT_SETTINGS, logo: "site/x.png" };
  const ok = validateSettings({ ...base, contact: { ...base.contact, instagram: "https://instagram.com/me", whatsapp: "+91 98765 43210" } }, base);
  assert.equal(ok.contact.instagram, "https://instagram.com/me");
  assert.equal(ok.contact.whatsapp, "+919876543210");
  assert.equal(ok.logo, "site/x.png");
  // media paths cannot be set through the text settings endpoint
  assert.equal(validateSettings({ ...base, logo: "../../etc/passwd" }, base).logo, "site/x.png");
  assert.throws(() => validateSettings({ ...base, contact: { ...base.contact, instagram: "javascript:alert(1)" } }, base), ValidationError);
  assert.throws(() => validateSettings({ ...base, contact: { ...base.contact, email: "nope" } }, base), ValidationError);
  assert.throws(() => validateSettings({ ...base, brandName: "" }, base), ValidationError);
});

test("storage paths cannot escape the storage folder", () => {
  assert.ok(storagePath("videos/a.mp4").endsWith("a.mp4"));
  assert.throws(() => storagePath("../package.json"));
  assert.throws(() => storagePath("videos/../../x"));
  assert.throws(() => storagePath(""));
});

test("formatDuration", () => {
  assert.equal(formatDuration(71.98), "1:12");
  assert.equal(formatDuration(null), "--:--");
});

test("project URLs are readable and resolve back to the short id", async () => {
  const { projectPath, shortIdFrom } = await import("./constants.ts");
  const id = "53210889-f351-4a56-a28c-2e2ec974e683";
  assert.equal(projectPath({ id, title: "Dark Circles: Is It Really Just Sleep?" }), "/work/dark-circles-is-it-really-just-sleep-53210889");
  assert.equal(projectPath({ id, title: "₹59 Se ₹4 Crore?" }), "/work/59-se-4-crore-53210889");
  assert.equal(projectPath({ id, title: "हिंदी" }), "/work/53210889");
  assert.equal(shortIdFrom("dark-circles-53210889"), "53210889");
  assert.equal(shortIdFrom("53210889"), "53210889");
  assert.equal(shortIdFrom("../etc"), null);
});

test("waveform peaks are bucketed and normalised", async () => {
  const { peaksFrom } = await import("./media.ts");
  const pcm = new Int16Array([0, 100, -200, 50, 16384, -16384, 0, 0]);
  assert.deepEqual(peaksFrom(pcm, 4), [0.01, 0.01, 1, 0]);
  assert.deepEqual(peaksFrom(new Int16Array(8), 2), [0, 0]); // silence stays flat, no NaN
});
