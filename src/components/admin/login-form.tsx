"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (res?.ok) {
      window.location.href = "/admin";
      return;
    }
    setError(body?.error || "Could not sign in.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="glass mt-8 space-y-4 rounded-3xl p-6">
      <label className="block">
        <span className="eyebrow mb-2 block !text-[10px]">Email</span>
        <input name="email" type="email" required autoComplete="username" className="field" autoFocus />
      </label>
      <label className="block">
        <span className="eyebrow mb-2 block !text-[10px]">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="field" />
      </label>
      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <button className="btn-primary w-full" disabled={busy}>
        {busy && <Loader2 className="size-4 animate-spin" />} Sign in
      </button>
    </form>
  );
}
