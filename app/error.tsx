"use client";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="grid min-h-[70vh] place-items-center px-5 text-center"><div><h1 className="font-display text-5xl uppercase">Kuna hitilafu · Something went wrong</h1><button onClick={reset} className="btn-ink mt-8">Jaribu tena · Try again</button></div></main>;
}
