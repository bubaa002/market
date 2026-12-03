"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PALETTES } from "@/lib/format";
import type { Settings } from "@/lib/types";

/** Inside the owner's editor the shop runs in a frame: it shows unsaved words live, and a tap on a word opens it. Does nothing for shoppers. */
export function usePreview(settings: Settings): Settings {
  const router = useRouter();
  const [draft, setDraft] = useState<Settings | null>(null);
  useEffect(() => {
    if (window.parent === window) return; // only our own pages may frame the shop (frame-ancestors 'self')
    const here = window.location.origin, root = document.documentElement;
    const tell = (m: object) => window.parent.postMessage({ shop: m }, here);
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== here || e.source !== window.parent || !e.data?.studio) return;
      const { settings: s, focus, refresh } = e.data.studio as { settings?: Settings; focus?: string; refresh?: boolean };
      root.dataset.studio = "1";
      if (s) { setDraft(s); const [a, i, d] = PALETTES[s.accent]; root.style.setProperty("--accent", a); root.style.setProperty("--accent-ink", i); root.style.setProperty("--accent-deep", d); }
      if (refresh) router.refresh();
      if (focus !== undefined) {
        document.querySelectorAll("[data-edit-on]").forEach((x) => x.removeAttribute("data-edit-on"));
        const el = [...document.querySelectorAll<HTMLElement>(`[data-edit="${CSS.escape(focus)}"]`)].find((x) => x.offsetParent !== null || x.getClientRects().length);
        el?.setAttribute("data-edit-on", ""); el?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    const onClick = (e: MouseEvent) => {
      const at = e.target as HTMLElement;
      const el = at.closest<HTMLElement>("[data-edit],[data-go]");
      const out = at.closest<HTMLAnchorElement>("a[target=_blank]");
      if (el || out) { e.preventDefault(); e.stopPropagation(); }
      if (el) tell(el.dataset.edit ? { edit: el.dataset.edit } : { go: el.dataset.go });
    };
    const onSubmit = (e: Event) => { e.preventDefault(); e.stopPropagation(); }; // nothing is really ordered or sent from here
    window.addEventListener("message", onMsg);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    tell({ ready: true });
    return () => { window.removeEventListener("message", onMsg); document.removeEventListener("click", onClick, true); document.removeEventListener("submit", onSubmit, true); };
  }, [router]);
  return draft ?? settings;
}
