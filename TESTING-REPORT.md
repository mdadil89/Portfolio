# Testing Report

Date: 2026-12-04 · Node 26.13.1 · Next.js 16.5 · FFmpeg 9.1 · Windows 11.
Tested in the dev server and a production build (`next build` + `next start`).

## Summary

| Area | Result |
|---|---|
| Unit tests (`npm test`) | **7/7 pass** |
| Type check (`tsc --noEmit`) | **Clean** |
| Lint (`eslint`) | **0 errors.** 4 warnings, all intentional full-page reloads via `window.location.href`. |
| Production build | **Passes.** One harmless warning: no fallback-font metrics for Big Shoulders. |
| Original source videos | **Untouched.** All 9 imported sources exist with sizes unchanged, and every last-modified time is earlier than the project's creation. |
| Storage integrity | **0 missing files** across every project's video, preview, poster and original (196 MB). |

## Video discovery and import

- **Sources scanned**:
  - `E:\AI VIDEO EDITING CLIENT` (exports plus project folders).
  - `E:\anti ai video editing`.
- **9 final exports chosen**: 8 published and 1 draft. Each has a title, category, description, tags, poster frame and web/preview/poster versions.
- **Skipped**: older or duplicate versions:
  - Samay Raina v1–v3.
  - Train Ticket v1.
  - Fashion World 31 s cut.
  - Anabiya v1/v2.
  - `_preview` style tests.
- **Draft on purpose**: *Medical Fundraiser Appeal*. It shows a private patient's medical details, a phone number and a donation QR code, so publishing it is the owner's decision.
- **Showreel**: a 19.2 s, 720×1280, muted montage of 8 clips.

## Security (curl, against dev and production)

| Check | Expected | Result |
|---|---|---|
| Admin API without a session | 401 | ✅ |
| Admin pages without a session | 307 → `/admin/login` | ✅ |
| Login from a foreign `Origin` | 403 | ✅ |
| Wrong password | 401, generic message | ✅ |
| Repeated logins | 429 after 8 attempts in 15 min | ✅ (9th attempt → 429) |
| `/media/../` traversal | 400/404 | ✅ |
| `/media` unknown extension | 404 | ✅ |
| `/media` Range request | 206 Partial Content | ✅ |
| Security headers | nosniff, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy | ✅ |
| `/admin` indexing | `X-Robots-Tag: noindex, nofollow` | ✅ |
| Contact form bad input | 400 | ✅ |
| `javascript:` URLs in social links | Rejected | ✅ |
| Probe error messages | No server paths leaked | ✅ |

## Admin functions (browser)

- **Sign-in**: sign-in, dashboard stats and sign-out all work.
- **Upload** of a test 9:16 MP4: progress bar, then processing, then the editor; it was published and appeared on the homepage.
- **Replace video**:
  - A corrupt file was rejected, and the live video was kept with the error shown.
  - A replacement with a 16:9 WebM kept the title, tags, status and position, and switched the card to landscape at 1920×1080.
- **Poster**: setting the poster from the current frame works; so do uploading a poster image and rejecting a wrong file type.
- **Ordering**:
  - Featured toggle, publish/unpublish and the arrow buttons work.
  - Drag-and-drop reordering saves.
  - The homepage order matches the admin order.
- **Search and filters**: searching by title, description or tags works, as do the status and category filters.
- **Delete**: the confirmation dialog appears; deletion removes the project's storage files and never touches the source.
- **Site content**:
  - Edits to hero, about, services, socials, contact and SEO go live.
  - Profile-image upload and removal work, and the removed file is deleted.
- **Messages**: a contact-form submission arrives in the inbox; mark-read and delete work.
- All test data (QA uploads and messages) was removed afterwards, and the original order was restored.

## Public site (browser)

- **Grid**: category filter chips show only categories that have published work. Landscape cards span 2 columns.
- **Cards**: a muted preview plays on hover (fine pointers only, and not with reduced motion).
- **Modal**:
  - It plays the full video (readyState 4) and shows loading and error states.
  - Prev/next buttons and arrow keys switch projects; Escape and a backdrop click close it.
  - Focus starts on the Close button.
- **Reduced motion**: reveal animations, the marquee and the showreel autoplay are all turned off.
- **SEO**: `generateMetadata` provides title, description, OG and Twitter tags, plus JSON-LD with an ItemList of VideoObjects. `sitemap.xml` includes video entries; `robots.txt` disallows `/admin` and `/api/`.

## Responsive

| Width | Checks |
|---|---|
| 375 px | No horizontal overflow; menu, 2-column grid and modal work. Admin rows wrap their actions onto a second line. |
| 768 px | No overflow; admin list fits on one row. |
| Desktop | Full layout. |

## Persistence

- The production server was stopped and started again.
- All 9 projects, settings, media URLs (206 on Range), auth guard and sitemap were the same before and after.
- Video jobs left `pending` are re-queued on start by `instrumentation.ts`. Restarting in the middle of an encode was not tried.

## Not tested, or limited

- **Real deployment**: no live HTTPS deployment or nginx proxy. The deployment steps in DEPLOYMENT.md are documented, not executed.
- **Production login**: not exercised end to end over HTTPS. Over plain HTTP the cookie is `Secure`, so this needs HTTPS or `INSECURE_COOKIES=1`. The same code path was tested in dev.
- **Browsers**: Chromium only. Safari and Firefox were not tested.
- **Large uploads**: very large uploads (over 1 GB) were not tried. Streaming and the limit are implemented, and the limit is unit-checked.
