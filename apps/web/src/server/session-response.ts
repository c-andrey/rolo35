import { createSession, setSessionCookie } from "./auth";
import { meJson } from "./account";
import { db, schema } from "./db";
import { eq } from "drizzle-orm";
import { json } from "./http";

/**
 * Depois de login/cadastro: o app (header x-client: mobile) recebe o token no corpo;
 * a web recebe cookie httpOnly e nunca vê o token.
 */
export async function finishLogin(req: Request, userId: string, status: number) {
  const mobile = req.headers.get("x-client") === "mobile";
  const { token, expiresAt } = await createSession(userId, mobile ? "mobile" : "web", req.headers.get("user-agent"));
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  const user = meJson({
    id: u.id,
    handle: u.handle,
    displayName: u.displayName,
    email: u.email,
    role: u.role,
    avatarColor: u.avatarColor,
    bio: u.bio,
    providers: u.providers,
  });
  if (mobile) return json({ token, expiresAt: expiresAt.toISOString(), user }, status);
  await setSessionCookie(token, expiresAt);
  return json({ user }, status);
}
