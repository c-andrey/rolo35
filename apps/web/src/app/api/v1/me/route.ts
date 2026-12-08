import { authed, body } from "@/server/http";
import { meJson, profileInput, updateProfile } from "@/server/account";

export const GET = authed(async ({ user }) => ({ user: meJson(user) }));
export const PATCH = authed(async ({ req, user }) => {
  await updateProfile(user.id, await body(req, profileInput));
  return { ok: true };
});
