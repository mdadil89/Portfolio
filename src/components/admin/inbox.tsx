"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { api } from "./api";
import { ConfirmButton } from "./confirm";
import { LocalTime } from "./local-time";

export type Message = {
  id: number;
  name: string;
  email: string;
  kind: string;
  budget: string;
  body: string;
  read: number;
  created_at: string;
};

export function Inbox({ initial }: { initial: Message[] }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function mark(m: Message, read: boolean) {
    setMessages((ms) => ms.map((x) => (x.id === m.id ? { ...x, read: Number(read) } : x)));
    await api(`/api/admin/messages/${m.id}`, { method: "PATCH", json: { read } }).catch((e) => setError(e.message));
    router.refresh();
  }

  async function remove(m: Message) {
    try {
      await api(`/api/admin/messages/${m.id}`, { method: "DELETE" });
      setMessages((ms) => ms.filter((x) => x.id !== m.id));
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <p className="eyebrow">Contact form</p>
      <h1 className="display mt-2 text-5xl">Messages</h1>
      <p className="mt-3 text-sm text-muted">Inquiries sent through the contact form on your site.</p>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <ul className="mt-8 space-y-3">
        {messages.length === 0 && <li className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">No messages yet.</li>}
        {messages.map((m) => (
          <li key={m.id} className={`rounded-2xl border p-5 ${m.read ? "border-line bg-surface/50" : "border-amber/40 bg-surface"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {!m.read && <span className="mr-2 inline-block size-2 rounded-full bg-amber align-middle" aria-label="Unread" />}
                  {m.name} <span className="font-normal text-muted">· {m.email}</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-dim">
                  {m.kind}
                  {m.budget && ` · Budget: ${m.budget}`} · <LocalTime iso={m.created_at} />
                </p>
              </div>
              <div className="flex gap-1">
                <a
                  href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.kind}`)}`}
                  className="grid size-9 place-items-center rounded-full text-dim hover:text-bone"
                  aria-label={`Reply to ${m.name}`}
                  onClick={() => !m.read && mark(m, true)}
                >
                  <Reply className="size-4" />
                </a>
                <button
                  type="button"
                  onClick={() => mark(m, !m.read)}
                  className="grid size-9 place-items-center rounded-full text-dim hover:text-bone"
                  aria-label={m.read ? "Mark as unread" : "Mark as read"}
                >
                  {m.read ? <Mail className="size-4" /> : <MailOpen className="size-4" />}
                </button>
                <ConfirmButton
                  title="Delete message?"
                  message={`The message from ${m.name} will be deleted permanently.`}
                  onConfirm={() => remove(m)}
                  className="grid size-9 place-items-center rounded-full text-dim hover:text-danger"
                  ariaLabel={`Delete message from ${m.name}`}
                >
                  <Trash2 className="size-4" />
                </ConfirmButton>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-bone/90">{m.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
