import { NextResponse, type NextRequest } from "next/server";

// CORS só para a API e só para origens listadas em CORS_ORIGINS (ex.: o app Expo rodando na web).
// O app nativo (iOS/Android) não precisa de CORS. Sessões por cookie nunca são liberadas cross-origin.
const ORIGINS = (process.env.CORS_ORIGINS ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:8081,http://localhost:8099"))
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export function proxy(req: NextRequest) {
  const origin = req.headers.get("origin");
  const allowed = origin && ORIGINS.includes(origin);
  if (req.method === "OPTIONS") {
    return new NextResponse(null, {
      status: allowed ? 204 : 403,
      headers: allowed ? corsHeaders(origin) : {},
    });
  }
  const res = NextResponse.next();
  if (allowed) for (const [k, v] of Object.entries(corsHeaders(origin))) res.headers.set(k, v);
  return res;
}

function corsHeaders(origin: string): Record<string, string> {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "authorization,content-type,x-client",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}

export const config = { matcher: "/api/v1/:path*" };
