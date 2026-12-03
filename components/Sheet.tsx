"use client";
import { useEffect, useRef, useState } from "react";

/** A side panel on computers and a bottom sheet on phones (swipe the handle down to close). Built on <dialog>, so focus and Esc are handled by the browser. */
export default function Sheet({ open, onClose, label, side = "right", dark, children }: { open: boolean; onClose: () => void; label: string; side?: "right" | "left" | "bottom"; dark?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const last = useRef<React.ReactNode>(null); // what to show while sliding away
  const y0 = useRef<number | null>(null);
  const [out, setOut] = useState(false);
  const [drag, setDrag] = useState(0);
  useEffect(() => { if (open) last.current = children; });
  useEffect(() => {
    const d = ref.current; if (!d) return;
    const root = document.documentElement.style;
    if (open) {
      setOut(false); setDrag(0);
      if (!d.open) d.showModal();
      root.overflow = "hidden";
      return;
    }
    if (!d.open) return;
    setOut(true);
    const id = setTimeout(() => { root.overflow = ""; d.close(); setOut(false); setDrag(0); last.current = null; }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320);
    return () => clearTimeout(id);
  }, [open]);
  useEffect(() => () => { document.documentElement.style.overflow = ""; }, []);
  const end = () => { if (y0.current === null) return; y0.current = null; if (drag > 90) onClose(); else setDrag(0); };
  const desk = side === "bottom" ? "sm:mx-auto sm:mb-6 sm:mt-auto sm:max-w-md sm:rounded-[28px]" : side === "left" ? "sheet-left sm:mr-auto sm:ml-0 sm:my-0 sm:h-dvh sm:max-h-none sm:max-w-sm sm:rounded-none" : "sheet-right sm:ml-auto sm:mr-0 sm:my-0 sm:h-dvh sm:max-h-none sm:max-w-md sm:rounded-none";
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }} onClose={(e) => { if (e.target === e.currentTarget && open) onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={drag ? { transform: `translateY(${drag}px)` } : undefined}
      className={`sheet ${out ? "sheet-out" : ""} m-0 mt-auto hidden max-h-[90dvh] w-full max-w-none overflow-hidden rounded-t-[28px] p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex ${desk} ${dark ? "on-dark bg-ink text-white" : "bg-cream text-ink"}`}>
      <div className="flex max-h-[inherit] w-full flex-col">
        <div aria-hidden className="touch-none pb-1 pt-3 sm:hidden" onTouchStart={(e) => { y0.current = e.touches[0].clientY; }} onTouchMove={(e) => { if (y0.current !== null) setDrag(Math.max(0, e.touches[0].clientY - y0.current)); }} onTouchEnd={end} onTouchCancel={end}><div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-20" /></div>
        {open ? children : last.current}
      </div>
    </dialog>
  );
}
