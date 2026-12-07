"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
const utc = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

/**
 * A timestamp in the viewer's own locale and time zone. The server (and the first client render)
 * use a fixed UTC format so hydration always matches, then React swaps in the local one.
 */
export function LocalTime({ iso }: { iso: string }) {
  const d = new Date(iso);
  const text = useSyncExternalStore(
    noop,
    () => d.toLocaleString(),
    () => `${utc.format(d)} UTC`,
  );
  return (
    <time dateTime={iso} title={iso}>
      {text}
    </time>
  );
}
