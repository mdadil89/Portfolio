// shortcut: in-memory fixed window per process; use Redis or similar if you run more than one app instance.
const hits = new Map<string, { count: number; reset: number }>();

/** Returns seconds to wait when the limit is exceeded, otherwise 0. */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  const h = hits.get(key);
  if (!h || h.reset <= now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    return 0;
  }
  h.count++;
  return h.count > limit ? Math.ceil((h.reset - now) / 1000) : 0;
}

export function clientIp(req: Request) {
  // Behind a reverse proxy, set TRUST_PROXY=1 so the forwarded address is used.
  if (process.env.TRUST_PROXY === "1") {
    const f = req.headers.get("x-forwarded-for");
    if (f) return f.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") ?? "local";
}
