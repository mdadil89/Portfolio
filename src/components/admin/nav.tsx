"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Film, Inbox, KeyRound, LayoutDashboard, LogOut, Settings, Upload } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/projects", label: "Projects", Icon: Film },
  { href: "/admin/projects/new", label: "Upload video", Icon: Upload },
  { href: "/admin/content", label: "Site content", Icon: Settings },
  { href: "/admin/messages", label: "Messages", Icon: Inbox },
  { href: "/admin/account", label: "Account", Icon: KeyRound },
];

export function AdminNav({ email, unread }: { email: string; unread: number }) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/admin" ? path === href : href === "/admin/projects" ? path === href || /^\/admin\/projects\/(?!new)/.test(path) : path.startsWith(href);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  return (
    <aside className="border-b border-line bg-surface/50 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between px-5 py-4 lg:block lg:px-6 lg:py-7">
        <Link href="/admin" className="display flex items-center gap-2 text-2xl">
          <span className="size-2.5 rounded-full bg-amber" /> Studio admin
        </Link>
        <p className="mt-1 hidden truncate font-mono text-[11px] text-dim lg:block">{email}</p>
      </div>
      <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3 lg:flex-1 lg:px-3">
        <ul className="flex gap-1 lg:flex-col">
          {LINKS.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm whitespace-nowrap transition ${
                  active(href) ? "bg-amber/12 text-amber" : "text-muted hover:bg-white/5 hover:text-bone"
                }`}
              >
                <Icon className="size-4" />
                {label}
                {label === "Messages" && unread > 0 && (
                  <span className="ml-auto rounded-full bg-amber px-1.5 font-mono text-[10px] text-[#140d03]">{unread}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden space-y-1 border-t border-line p-3 lg:block">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-white/5 hover:text-bone">
          <ExternalLink className="size-4" /> View site
        </a>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-white/5 hover:text-bone"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
      <div className="flex gap-2 px-3 pb-3 lg:hidden">
        <a href="/" target="_blank" className="btn-ghost !py-2 text-xs">
          View site
        </a>
        <button type="button" onClick={logout} className="btn-ghost !py-2 text-xs">
          Sign out
        </button>
      </div>
    </aside>
  );
}
