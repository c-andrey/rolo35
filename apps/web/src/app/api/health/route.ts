import { sql } from "@/server/db";
import { demoMode } from "@/server/tmdb";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await sql`select 1`;
    return Response.json({ ok: true, db: "up", tmdb: demoMode() ? "demo" : "live" });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503 });
  }
}
