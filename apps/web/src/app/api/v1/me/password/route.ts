import { authed, body } from "@/server/http";
import { changePassword, passwordInput } from "@/server/account";

export const POST = authed(async ({ req, user }) => {
  await changePassword(user.id, await body(req, passwordInput));
  return { ok: true };
});
