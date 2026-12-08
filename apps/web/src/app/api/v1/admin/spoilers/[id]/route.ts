import { adminOnly, body, intParam } from "@/server/http";
import { moderateSpoiler, spoilerAction } from "@/server/spoilers";

export const POST = adminOnly<{ id: string }>(async ({ req, params, user }) => {
  const { action } = await body(req, spoilerAction);
  await moderateSpoiler(user.id, intParam(params.id), action);
  return { ok: true };
});
