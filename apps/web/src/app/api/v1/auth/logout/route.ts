import { route } from "@/server/http";
import { getAuth, destroySession, clearSessionCookie } from "@/server/auth";

export const POST = route(async ({ req }) => {
  const a = await getAuth(req);
  if (a) await destroySession(a.token);
  await clearSessionCookie();
  return { ok: true };
});
