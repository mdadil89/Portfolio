# Video Editor Portfolio + Admin

A portfolio site for a video editor with its own admin dashboard. Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, Node's built-in SQLite and FFmpeg.

Everything here is free and open source. There are no external services, accounts or API keys.

- **Public site**, one page per section, sharing a header and footer:
  - `/` Home: hero with the showreel, featured work, About and Services teasers, a call to action.
  - `/work`: all published videos, with category filters and a play window (cards keep their 9:16 or 16:9 shape).
  - `/work/<title>-<id>`: each video's own shareable page, with the player, details, previous/next and more work. Old links redirect after a title change.
  - `/about`, `/services` and `/contact`, each with its own page.
  - SEO: per-page titles, Open Graph, a video sitemap, `robots.txt` and JSON-LD.
- **Admin** (`/admin`)
  - Sign-in with hashed passwords and sessions.
  - Dashboard with stats and storage use.
  - Video management: upload with progress, replace, delete, edit details, poster from a frame or an upload, publish/draft, featured, drag-and-drop ordering, search and filters.
  - Site content editor (hero, about, services, socials, contact, SEO, logo, profile image, showreel).
  - Contact-message inbox and password change.

## Requirements

- **Node.js 22.13 or newer.** The app uses the built-in `node:sqlite` module; it was developed on Node 26.
- **FFmpeg and ffprobe**, either on `PATH` or set through `FFMPEG_PATH` and `FFPROBE_PATH`.
  - Windows: `winget install Gyan.FFmpeg`.
  - macOS: `brew install ffmpeg`.
  - Debian/Ubuntu: `apt install ffmpeg`.

## Install and run locally

```bash
npm install
cp .env.example .env            # optional; defaults work locally
npm run admin:create -- you@example.com
npm run dev                     # http://localhost:3000  ·  admin at /admin
```

`admin:create` asks for a password (at least 10 characters), or generates one if you just press Enter. Running it again for the same email resets that admin's password.

For a production build on your own machine:

```bash
npm run build
npm start
```

## Importing existing videos

`npm run import:videos` reads `scripts/import-manifest.json`. That file lists the chosen final exports along with their titles, categories, descriptions, tags and poster times.

- Each source video is **copied** into `storage/`. Originals are only read, never changed or deleted.
- It builds a web-optimised MP4, a short muted hover preview and a poster for each one.
- If no showreel is set, it also builds one.
- It is safe to run again: videos already imported are skipped.
- `npm run import:videos -- --showreel` rebuilds only the showreel.
- Set `IMPORT_SOURCE_ROOT` if the exports folder has moved.

## How media works

- Uploads stream straight to disk, up to `MAX_UPLOAD_MB`; nothing is stored in the database.
- A background queue (one job at a time) then:
  - probes the file;
  - encodes an H.264 MP4 (short side at most 1080px, `faststart`);
  - cuts a 6-second muted 360p hover preview;
  - extracts a JPEG poster.
- The uploaded original is kept in `storage/originals/`.
- **Replace video** keeps the title, tags, status and position. The new files only go live once processing succeeds; if it fails, the old video stays up and the error appears in the admin.
- Jobs interrupted by a restart pick up again on the next start (`src/instrumentation.ts`).
- The home page timeline shows each video's real audio waveform. `/api/waveform/<id>` works it out with FFmpeg the first time it is asked for, then caches it in `storage/waves/`. Only published projects are served.
- Files are served from `/media/...` with HTTP Range support, so videos can seek, and with long-lived cache headers. File names are random UUIDs.

## Project layout

```
src/app/                 public page, sitemap, robots, /media file server
src/app/admin/           login + dashboard pages (all server-checked)
src/app/api/             auth, contact, admin JSON/upload endpoints
src/components/site/     public UI (hero, work grid, modal, about, services, contact)
src/components/admin/    admin UI (project manager, editor, uploader, content editor, inbox)
src/lib/                 db, auth, storage, media (ffmpeg queue), projects, settings, rate limit
scripts/                 create-admin, import-videos (+ manifest)
data/                    SQLite database (git-ignored)
storage/                 processed media (git-ignored)
```

## Checks

```bash
npm test          # unit tests (passwords, rate limit, validation, path traversal…)
npx tsc --noEmit  # type check
npm run lint
```

## Security notes

- **Passwords**: hashed with scrypt.
- **Sessions**:
  - Sessions are random 256-bit tokens; the database stores only their SHA-256 hash.
  - The cookie is `httpOnly`, `SameSite=Strict`, `Secure` in production, and lasts 14 days.
  - Changing your password signs out every other session.
- **Access and CSRF**: every admin page and API checks the session on the server. Every state-changing request must come from the same origin.
- **Rate limits**:
  - login: 8 attempts per 15 minutes;
  - contact form: 5 messages per hour, plus a honeypot field;
  - password change.
- **Uploads**: file types are allow-listed and every file is checked by ffprobe or ffmpeg. Storage paths are guarded against `../` traversal.
- **Headers**: security headers on every response, and `/admin` is `noindex`.
- **Secrets**: no credentials live in code. Admins are created with `npm run admin:create`.

See [DEPLOYMENT.md](DEPLOYMENT.md) for hosting and [TESTING-REPORT.md](TESTING-REPORT.md) for what was tested.
