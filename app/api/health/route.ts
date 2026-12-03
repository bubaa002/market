import { asVisitor } from "@/lib/db";

// Called daily by Vercel Cron: proves the database answers, and counts as activity.
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });
  try { await asVisitor("health"); return Response.json({ ok: true }); } catch (e) { console.error("[health]", e); return Response.json({ ok: false }, { status: 503 }); }
}
