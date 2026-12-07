"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "./api";

export function PasswordForm() {
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (d.next !== d.confirm) return setMsg({ kind: "error", text: "The new passwords do not match." });
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/admin/password", { method: "POST", json: { current: d.current, next: d.next } });
      form.reset();
      setMsg({ kind: "ok", text: "Password changed." });
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl border border-line bg-surface p-6">
      <label className="block">
        <span className="eyebrow mb-2 block !text-[10px]">Current password</span>
        <input name="current" type="password" required autoComplete="current-password" className="field" />
      </label>
      <label className="block">
        <span className="eyebrow mb-2 block !text-[10px]">New password (min. 10 characters)</span>
        <input name="next" type="password" required minLength={10} autoComplete="new-password" className="field" />
      </label>
      <label className="block">
        <span className="eyebrow mb-2 block !text-[10px]">Confirm new password</span>
        <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className="field" />
      </label>
      {msg && (
        <p role="status" className={`text-sm ${msg.kind === "ok" ? "text-ok" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
      <button className="btn-primary" disabled={busy}>
        {busy && <Loader2 className="size-4 animate-spin" />} Change password
      </button>
    </form>
  );
}
