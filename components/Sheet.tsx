"use client";
import { useEffect, useRef } from "react";

/** A side panel on computers and a bottom sheet on phones. Built on <dialog>, so focus and Esc are handled by the browser. */
export default function Sheet({ open, onClose, label, side = "right", dark, children }: { open: boolean; onClose: () => void; label: string; side?: "right" | "left" | "bottom"; dark?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { d.showModal(); document.documentElement.style.overflow = "hidden"; }
    if (!open && d.open) d.close();
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);
  const desk = side === "bottom" ? "sm:mx-auto sm:mb-6 sm:mt-auto sm:max-w-md sm:rounded-[28px]" : side === "left" ? "sm:mr-auto sm:ml-0 sm:my-0 sm:h-dvh sm:max-h-none sm:max-w-sm sm:rounded-none" : "sm:ml-auto sm:mr-0 sm:my-0 sm:h-dvh sm:max-h-none sm:max-w-md sm:rounded-none";
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={`m-0 mt-auto hidden max-h-[90dvh] w-full max-w-none overflow-hidden rounded-t-[28px] p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex ${desk} ${dark ? "on-dark bg-ink text-white" : "bg-cream text-ink"}`}>
      <div className="flex max-h-[inherit] w-full animate-[fadeUp_.35s_cubic-bezier(.16,1,.3,1)] flex-col">{open && children}</div>
    </dialog>
  );
}
