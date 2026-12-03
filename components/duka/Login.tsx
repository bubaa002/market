"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { forgotPassword, signIn } from "@/lib/duka-actions";
import type { Lang } from "@/lib/types";
import Invite, { useEmailLink } from "./Invite";
import { errorText, Field, input, LangPick, orange, useL } from "./ui";

export default function Login({ name, lang0, demo }: { name: string; lang0: Lang; demo: boolean }) {
  const [l, lang, setLang] = useL(lang0);
  const router = useRouter();
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [show, setShow] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const [link, clear] = useEmailLink();
  const [sent, setSent] = useState(false);
  const forgot = async () => { if (busy) return; if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(errorText(l, "bad_email")); setBusy(true); setError(""); const r = await forgotPassword(email).catch(() => ({ ok: false as const, error: "failed" })); if (r.ok) setSent(true); else setError(errorText(l, r.error)); setBusy(false); };
  return (
    <main lang={lang} className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <div className="flex justify-end"><LangPick lang={lang} set={setLang} /></div>
      {link ? <div className="mt-12 rounded-3xl bg-white p-6 shadow-sm"><p className="mb-4 text-center font-display text-3xl uppercase">{name}</p><Invite link={link} l={l} done={clear} /></div> : <form onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); setError(""); const r = await signIn(email, pw).catch(() => ({ ok: false as const, error: "failed" })); if (r.ok) router.refresh(); else { setError(errorText(l, r.error)); setBusy(false); } }} className="mt-12 space-y-5 rounded-3xl bg-white p-6 shadow-sm">
        <div className="text-center"><p className="font-display text-3xl uppercase">{name}</p><h1 className="mt-4 text-2xl font-bold">{l("Ingia dukani kwako", "Sign in to your shop")}</h1>{demo && <p className="mt-2 rounded-2xl bg-cream p-3">{l("Huu ni mfano. Nenosiri ni", "This is a demo. The password is")} <b>demo</b></p>}</div>
        {!demo && <Field label={l("Barua pepe", "Email")}><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></Field>}
        <Field label={l("Nenosiri", "Password")}><input type={show ? "text" : "password"} required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} /></Field>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-6 w-6 accent-ink" />{l("Onyesha nenosiri", "Show password")}</label>
        {error && <p role="alert" className="rounded-2xl bg-danger px-4 py-3 text-center font-semibold text-white">{error}</p>}
        <button disabled={busy} className={orange}>{busy ? "…" : l("Ingia", "Sign in")}</button>
        {!demo && (sent ? <p role="status" className="rounded-2xl bg-cream p-3 text-center">{l("Kama barua pepe hiyo ina akaunti, tumekutumia kiungo. Angalia na spam.", "If that email has a login, we sent it a link. Check spam too.")}</p> : <button type="button" onClick={forgot} className="min-h-11 w-full text-center font-semibold underline underline-offset-4">{l("Umesahau nenosiri?", "Forgot password?")}</button>)}
      </form>}
    </main>
  );
}
