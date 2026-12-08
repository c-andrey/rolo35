import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { and, eq, gt, sql as dsql } from "drizzle-orm";
import { db, schema } from "./db";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "cq_session";
const SESSION_DAYS = 60;

export type AuthUser = {
  id: string;
  handle: string;
  displayName: string;
  email: string;
  role: "user" | "admin";
  avatarColor: string;
  bio: string | null;
  providers: number[];
};

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(pw, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, s, k] = stored.split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const expected = Buffer.from(k, "base64");
  const key = await scryptAsync(pw, Buffer.from(s, "base64"), expected.length);
  return timingSafeEqual(key, expected);
}

const tokenId = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, platform: "web" | "mobile", userAgent: string | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.insert(schema.sessions).values({ id: tokenId(token), userId, platform, userAgent: userAgent?.slice(0, 300), expiresAt });
  return { token, expiresAt };
}

export async function destroySession(token: string) {
  await db.delete(schema.sessions).where(eq(schema.sessions.id, tokenId(token)));
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

const touched = new Map<string, string>(); // userId:platform → dia já registrado (evita UPSERT por request)

async function userFromToken(token: string, platform: "web" | "mobile"): Promise<AuthUser | null> {
  const rows = await db
    .select({
      id: schema.users.id,
      handle: schema.users.handle,
      displayName: schema.users.displayName,
      email: schema.users.email,
      role: schema.users.role,
      avatarColor: schema.users.avatarColor,
      bio: schema.users.bio,
      providers: schema.users.providers,
      bannedAt: schema.users.bannedAt,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, tokenId(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  const u = rows[0];
  if (!u || u.bannedAt) return null;
  const day = new Date().toLocaleDateString("en-CA", { timeZone: process.env.APP_TZ ?? "America/Sao_Paulo" });
  const k = `${u.id}:${platform}`;
  if (touched.get(k) !== day) {
    touched.set(k, day);
    await db
      .insert(schema.activityDays)
      .values({ userId: u.id, day, platform })
      .onConflictDoNothing();
    await db.update(schema.users).set({ lastSeenAt: dsql`now()` }).where(eq(schema.users.id, u.id));
  }
  const { bannedAt: _b, ...user } = u;
  void _b;
  return user;
}

/** Resolve o usuário de um Request de API: Bearer (app) tem prioridade sobre o cookie (web). */
export async function getAuth(req: Request): Promise<{ user: AuthUser; via: "bearer" | "cookie"; token: string } | null> {
  const h = req.headers.get("authorization");
  if (h?.startsWith("Bearer ")) {
    const token = h.slice(7).trim();
    const user = await userFromToken(token, "mobile");
    return user ? { user, via: "bearer", token } : null;
  }
  const c = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!c) return null;
  const user = await userFromToken(c, "web");
  return user ? { user, via: "cookie", token: c } : null;
}

/** Para Server Components: usuário logado via cookie (ou null). */
export async function currentUser(): Promise<AuthUser | null> {
  const c = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!c) return null;
  return userFromToken(c, "web");
}
