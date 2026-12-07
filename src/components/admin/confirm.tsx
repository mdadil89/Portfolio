"use client";
import { useRef } from "react";

/** A button that asks for confirmation in a modal before running `onConfirm`. */
export function ConfirmButton({
  children,
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  className,
  ariaLabel,
}: {
  children: React.ReactNode;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} aria-label={ariaLabel} onClick={() => ref.current?.showModal()}>
        {children}
      </button>
      <dialog ref={ref} className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-line bg-surface p-6 text-bone">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost !py-2" onClick={() => ref.current?.close()} autoFocus>
            Cancel
          </button>
          <button
            type="button"
            className="btn !bg-danger !py-2 text-[#1a0503] hover:opacity-90"
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
