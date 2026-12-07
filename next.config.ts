import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pages read live data from SQLite on every request; the classic dynamic model is simpler here.
  cacheComponents: false,
  poweredByHeader: false,
  // dev server only: lets a Cloudflare quick tunnel (https://<random>.trycloudflare.com) load the
  // hot-reload socket and /_next assets. Production (`npm start`) ignores this setting.
  allowedDevOrigins: ["*.trycloudflare.com"],
  turbopack: {
    // this folder is the project root, even if a stray package-lock.json sits in a parent folder
    root: path.resolve(import.meta.dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
