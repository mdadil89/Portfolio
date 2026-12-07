"use client";
import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";

const KINDS = ["Project inquiry", "Collaboration", "Business inquiry", "Other"];

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not send your message.");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="glass flex h-full min-h-80 flex-col items-center justify-center rounded-[1.8rem] p-10 text-center" role="status">
        <span className="grid size-14 place-items-center rounded-full bg-amber text-[#140d03]">
          <Check className="size-6" />
        </span>
        <h3 className="mt-6 text-2xl font-semibold">Message received</h3>
        <p className="mt-2 text-muted">Thanks for reaching out — I will reply to your email soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="glass space-y-4 rounded-[1.8rem] p-6 sm:p-8" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="eyebrow mb-2 block !text-[10px]">Name</span>
          <input name="name" required maxLength={100} autoComplete="name" className="field" placeholder="Your name" />
        </label>
        <label className="block">
          <span className="eyebrow mb-2 block !text-[10px]">Email</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" className="field" placeholder="you@company.com" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="eyebrow mb-2 block !text-[10px]">Inquiry type</span>
          <select name="kind" className="field" defaultValue={KINDS[0]}>
            {KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="eyebrow mb-2 block !text-[10px]">Budget (optional)</span>
          <input name="budget" maxLength={60} className="field" placeholder="e.g. per reel / monthly" />
        </label>
      </div>
      <label className="block">
        <span className="eyebrow mb-2 block !text-[10px]">Project details</span>
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          className="field resize-y"
          placeholder="What are you making, how many videos, and when do you need them?"
        />
      </label>
      {/* honeypot: hidden from people, bots tend to fill it */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={state === "sending"} className="btn-primary w-full !py-3.5">
        {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
