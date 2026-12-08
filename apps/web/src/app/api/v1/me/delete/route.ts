import { z } from "zod";
import { authed, body } from "@/server/http";
import { deleteAccount } from "@/server/account";
import { clearSessionCookie } from "@/server/auth";

export const POST = authed(async ({ req, user }) => {
  const { password } = await body(req, z.object({ password: z.string().min(1) }));
  await deleteAccount(user.id, password);
  await clearSessionCookie();
  return { ok: true };
});
