import { adminOnly, body, intParam } from "@/server/http";
import { resolveInput, resolveReport } from "@/server/admin";

export const POST = adminOnly<{ id: string }>(async ({ req, params, user }) => {
  const { action } = await body(req, resolveInput);
  await resolveReport(user.id, intParam(params.id), action);
  return { ok: true };
});
