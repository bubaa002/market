"use client";
import { W } from "./W";
import { useState } from "react";
import { subscribe } from "@/lib/actions";
import { buzz, useShop } from "./Shop";

export default function Subscribe({ kind, variant, dark, button }: { kind: "news" | "drop" | "restock"; variant?: string; dark?: boolean; button?: string }) {
  const { t } = useShop();
  const [v, setV] = useState("");
  const [state, setState] = useState<{ done?: boolean; code?: string | null; error?: string; busy?: boolean }>({});
  if (state.done) return <p role="status" className="animate-[fadeUp_.5s_both] text-lg font-semibold">{kind !== "news" ? t.notified : state.code ? <><W k="joined" /> <span className="rounded-lg bg-accent px-3 py-1 text-accent-ink">{state.code}</span></> : t.joinedNoCode}</p>;
  return (
    <form onSubmit={async (e) => {
      e.preventDefault(); if (state.busy) return; setState({ busy: true });
      const r = await subscribe(v, kind, variant).catch(() => ({ ok: false as const, error: "failed" }));
      if (r.ok) { buzz(40); setState({ done: true, code: r.data.code }); } else setState({ error: t.err[r.error] ?? t.err.failed });
    }}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input required value={v} onChange={(e) => setV(e.target.value)} maxLength={120} aria-label={t.phoneOrEmail} placeholder={t.phoneOrEmail} autoComplete="email"
          className={`min-h-[52px] min-w-0 flex-1 rounded-full border px-6 outline-none ${dark ? "border-white/30 bg-white/5 placeholder:text-white/55 focus:border-white" : "border-black/25 bg-white focus:border-ink"}`} />
        <button disabled={state.busy} className="btn-accent shrink-0">{button ?? (kind === "news" ? t.join : t.notify)}</button>
      </div>
      {state.error && <p role="alert" className={`mt-2 text-sm font-semibold ${dark ? "text-[#ffb4a0]" : "text-danger"}`}>{state.error}</p>}
    </form>
  );
}
