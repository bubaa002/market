import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { demoMode } from "@/lib/mode";

// Photos added while trying the demo. Real shops use Supabase Storage.
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!demoMode || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) return new Response("Not found", { status: 404 });
  try { return new Response(new Uint8Array(await readFile(join(tmpdir(), "stryde-photos", name))), { headers: { "Content-Type": name.endsWith("jpg") ? "image/jpeg" : name.endsWith("png") ? "image/png" : "image/webp" } }); } catch { return new Response("Not found", { status: 404 }); }
}
