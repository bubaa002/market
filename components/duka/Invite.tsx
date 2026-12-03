"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { acceptLink } from "@/lib/duka-actions";
import { black, errorText, Field, input, orange, type L } from "./ui";

export type Link = { access: string; refresh: string } | { code: string; type: "invite" | "recovery" } | "expired" | null;
/** Reads an emailed invite or reset link. The secret part is wiped from the address bar straight away. */
export function useEmailLink(): [Link, () => void] {
  const [link, setLink] = useState<Link>(null);
  useEffect(() => {
    const read = () => {
      const h = new URLSearchParams(window.location.hash.slice(1));
      const access = h.get("access_token"), refresh = h.get("refresh_token");
      const code = h.get("invite") ?? h.get("reset");
      if (!access && !code && !h.has("error_code")) return;
      window.history.replaceState(null, "", "/duka");
      setLink(code ? { code, type: h.has("invite") ? "invite" : "recovery" } : access && refresh ? { access, refresh } : "expired");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return [link, () => setLink(null)];
}

export default function Invite({ link, l, done }: { link: Exclude<Link, null>; l: L; done: () => void }) {
  const router = useRouter();
  const [pw, setPw] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  if (link === "expired") return <div className="space-y-4 text-center"><p className="text-xl font-bold">{l("Kiungo hiki kimeisha muda", "This link has expired")}</p><p>{l("Kinatumika mara moja tu. Bonyeza “Umesahau nenosiri” upate kingine.", "It only works once. Tap “Forgot password” to get a new one.")}</p><button onClick={done} className={black}>{l("Sawa", "OK")}</button></div>;
  return (
    <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); setError(""); const r = await acceptLink(link, pw).catch(() => ({ ok: false as const, error: "failed" })); if (r.ok) router.refresh(); else { setError(errorText(l, r.error)); setBusy(false); } }}>
      <h1 className="text-center text-2xl font-bold">{l("Karibu! Chagua nenosiri lako", "Welcome! Choose your password")}</h1>
      <Field label={l("Nenosiri jipya", "New password")} help={l("Herufi 8 au zaidi", "8 characters or more")}><input type="password" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} /></Field>
      {error && <p role="alert" className="rounded-2xl bg-danger px-4 py-3 text-center font-semibold text-white">{error}</p>}
      <button disabled={busy} className={orange}>{busy ? "…" : l("Hifadhi na uingie", "Save and go in")}</button>
    </form>
  );
}
