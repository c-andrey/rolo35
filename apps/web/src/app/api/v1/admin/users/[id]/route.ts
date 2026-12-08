import { adminOnly, body } from "@/server/http";
import { actOnUser, userAction } from "@/server/admin";

export const POST = adminOnly<{ id: string }>(async ({ req, params, user }) => {
  const { action } = await body(req, userAction);
  await actOnUser(user.id, params.id, action);
  return { ok: true };
});
