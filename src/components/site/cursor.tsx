"use client";
import { useEffect, useRef } from "react";

/**
 * Over anything marked data-cursor="Play" (or any label), the pointer becomes an amber disc with that word.
 * Fine pointers only, and off with reduced motion; the native cursor stays everywhere else.
 */
export function CursorLabel() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dot = el.current!;
    const label = dot.firstElementChild as HTMLElement;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0, on = false;
    const loop = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      dot.style.translate = `${cx}px ${cy}px`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = (e.target as Element | null)?.closest<HTMLElement>("[data-cursor]");
      if (t && !on) {
        cx = x;
        cy = y;
      }
      on = !!t;
      if (t) label.textContent = t.dataset.cursor!;
      dot.dataset.on = String(on);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    // hide on leave, and on click: a click often opens a dialog or navigates, leaving no pointermove to clear it
    const leave = () => {
      on = false;
      dot.dataset.on = "false";
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("click", leave);
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.classList.add("cursor-label");
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("click", leave);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("cursor-label");
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div ref={el} aria-hidden data-on="false" className="cursor-dot pointer-events-none fixed top-0 left-0 z-[70]">
      <span />
    </div>
  );
}
