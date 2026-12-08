import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth, type AuthUser } from "./auth";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = "Não encontrado") => new HttpError(404, what);
export const badRequest = (msg: string, details?: unknown) => new HttpError(400, msg, details);
export const forbidden = (msg = "Sem permissão") => new HttpError(403, msg);

export function json(data: unknown, init?: number | ResponseInit) {
  return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

function toResponse(e: unknown) {
  if (e instanceof HttpError) return json({ error: e.message, details: e.details }, e.status);
  if (e instanceof z.ZodError) {
    return json({ error: "Dados inválidos", details: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 400);
  }
  console.error("[api]", e);
  return json({ error: "Erro interno" }, 500);
}

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (args: { req: Request; params: P; user: AuthUser | null }) => Promise<Response | unknown>;
type AuthedHandler<P> = (args: { req: Request; params: P; user: AuthUser }) => Promise<Response | unknown>;

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Embrulha um route handler: resolve usuário (cookie ou Bearer), aplica proteção CSRF
 * para sessões por cookie e converte erros em JSON. O retorno pode ser um objeto (vira JSON 200).
 */
export function route<P = Record<string, string>>(fn: Handler<P>, opts: { auth?: false } = {}) {
  void opts;
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const auth = await getAuth(req);
      if (auth && auth.via === "cookie" && MUTATING.has(req.method)) checkCsrf(req);
      const params = ctx?.params ? await ctx.params : ({} as P);
      const out = await fn({ req, params, user: auth?.user ?? null });
      if (out instanceof Response) return out;
      return json(out ?? { ok: true });
    } catch (e) {
      return toResponse(e);
    }
  };
}

export function authed<P = Record<string, string>>(fn: AuthedHandler<P>) {
  return route<P>(async ({ req, params, user }) => {
    if (!user) throw new HttpError(401, "Faça login para continuar");
    // freio geral contra spam/scripts: 120 escritas por minuto por conta
    if (MUTATING.has(req.method)) rateLimit("w:" + user.id, 120, 60_000);
    return fn({ req, params, user });
  });
}

export function adminOnly<P = Record<string, string>>(fn: AuthedHandler<P>) {
  return authed<P>(async (a) => {
    if (a.user.role !== "admin") throw forbidden();
    return fn(a);
  });
}

/** Sessão por cookie: exige JSON (form cross-site não consegue) e Origin igual ao Host quando presente. */
function checkCsrf(req: Request) {
  const ct = req.headers.get("content-type") ?? "";
  if (req.method !== "DELETE" && !ct.includes("application/json")) {
    throw new HttpError(415, "Envie application/json");
  }
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    try {
      if (new URL(origin).host !== host) throw new HttpError(403, "Origem inválida");
    } catch (e) {
      if (e instanceof HttpError) throw e;
      throw new HttpError(403, "Origem inválida");
    }
  }
}

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let data: unknown;
  try {
    data = await req.json();
  } catch {
    throw badRequest("JSON inválido");
  }
  return schema.parse(data);
}

export function query(req: Request) {
  return new URL(req.url).searchParams;
}

export function intParam(v: string | null | undefined, name = "id"): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`${name} inválido`);
  return n;
}

// Rate limit simples em memória (um processo). Suficiente para login/cadastro numa instância.
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return;
  }
  if (++b.n > max) throw new HttpError(429, "Muitas tentativas. Tente de novo em instantes.");
}

export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}
