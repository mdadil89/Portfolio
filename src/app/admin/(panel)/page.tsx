import Link from "next/link";
import { AlertTriangle, ExternalLink, Film, HardDrive, Inbox, Loader2, Settings, Upload } from "lucide-react";
import { requireAdminPage } from "@/lib/auth.ts";
import { listProjects, projectStats } from "@/lib/projects.ts";
import { storageUsage } from "@/lib/storage.ts";
import { db } from "@/lib/db.ts";
import { formatBytes, formatDuration, mediaUrl } from "@/lib/constants.ts";

export default async function Dashboard() {
  await requireAdminPage();
  const s = projectStats();
  const usage = await storageUsage();
  const recent = listProjects()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const unread = (db().prepare("SELECT COUNT(*) AS n FROM messages WHERE read=0").get() as { n: number }).n;

  const cards = [
    ["Total projects", s.total ?? 0],
    ["Published", s.published ?? 0],
    ["Drafts", s.drafts ?? 0],
    ["Featured", s.featured ?? 0],
  ] as const;

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="display mt-2 text-5xl">Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/projects/new" className="btn-primary">
            <Upload className="size-4" /> Upload video
          </Link>
          <a href="/" target="_blank" className="btn-ghost">
            <ExternalLink className="size-4" /> View site
          </a>
        </div>
      </header>

      <section className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Project counts">
        {cards.map(([label, n]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-5">
            <p className="eyebrow !text-[10px]">{label}</p>
            <p className="display mt-3 text-5xl">{n}</p>
          </div>
        ))}
      </section>

      {(s.processing > 0 || s.failed > 0) && (
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          {s.processing > 0 && (
            <span className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-muted">
              <Loader2 className="size-4 animate-spin" /> {s.processing} processing
            </span>
          )}
          {s.failed > 0 && (
            <span className="flex items-center gap-2 rounded-full border border-danger/40 px-3 py-1.5 text-danger">
              <AlertTriangle className="size-4" /> {s.failed} failed — open the project to retry
            </span>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-line bg-surface p-6" aria-labelledby="recent">
          <div className="flex items-center justify-between">
            <h2 id="recent" className="font-semibold">Recently uploaded</h2>
            <Link href="/admin/projects" className="text-sm text-amber hover:underline">
              All projects
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-6 text-sm text-muted">No projects yet. Upload your first video.</p>
          ) : (
            <ul className="mt-5 divide-y divide-line">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/projects/${p.id}`} className="flex items-center gap-4 py-3 hover:opacity-90">
                    <span className="relative h-16 w-9 shrink-0 overflow-hidden rounded-md bg-surface-2">
                      {p.poster && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={mediaUrl(p.poster)!} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.title}</span>
                      <span className="font-mono text-[11px] text-dim">
                        {p.category} · {formatDuration(p.duration)}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase ${
                        p.status === "published" ? "bg-ok/12 text-ok" : "bg-white/5 text-muted"
                      }`}
                    >
                      {p.mediaState === "processing" ? "processing" : p.status}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-6" aria-labelledby="storage">
            <h2 id="storage" className="flex items-center gap-2 font-semibold">
              <HardDrive className="size-4 text-amber" /> Storage
            </h2>
            <p className="display mt-4 text-4xl">{formatBytes(usage.bytes)}</p>
            <p className="mt-1 text-sm text-muted">
              {usage.files} media files · portfolio copies {formatBytes(s.videoBytes ?? 0)}
            </p>
            {usage.free !== null && usage.total !== null && (
              <>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-amber"
                    style={{ width: `${Math.max(1, 100 - (usage.free / usage.total) * 100)}%` }}
                  />
                </div>
                <p className="mt-2 font-mono text-[11px] text-dim">
                  Disk: {formatBytes(usage.free)} free of {formatBytes(usage.total)}
                </p>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6" aria-labelledby="quick">
            <h2 id="quick" className="font-semibold">Quick actions</h2>
            <ul className="mt-4 space-y-1 text-sm">
              {[
                ["/admin/projects", "Reorder & publish projects", Film],
                ["/admin/content", "Edit hero, about, services & contact", Settings],
                ["/admin/messages", `Messages${unread ? ` (${unread} unread)` : ""}`, Inbox],
              ].map(([href, label, Icon]) => {
                const I = Icon as typeof Film;
                return (
                  <li key={href as string}>
                    <Link href={href as string} className="flex items-center gap-3 rounded-lg px-2 py-2 text-muted hover:bg-white/5 hover:text-bone">
                      <I className="size-4" /> {label as string}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
