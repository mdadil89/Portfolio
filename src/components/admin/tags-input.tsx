"use client";
import { useState } from "react";
import { X } from "lucide-react";

/** Type a tag and press Enter or comma to add it. */
export function TagsInput({ value, onChange, id }: { value: string[]; onChange: (tags: string[]) => void; id?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim().replace(/,$/, "");
    if (t && !value.includes(t) && value.length < 12) onChange([...value, t.slice(0, 32)]);
    setDraft("");
  };
  return (
    <div className="field flex flex-wrap items-center gap-1.5 !py-2">
      {value.map((t) => (
        <span key={t} className="flex items-center gap-1 rounded-full bg-white/8 py-1 pr-1.5 pl-2.5 text-xs">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove tag ${t}`} className="text-dim hover:text-bone">
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        placeholder={value.length ? "" : "e.g. Color grading, Motion graphics"}
        className="min-w-32 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-dim"
      />
    </div>
  );
}
