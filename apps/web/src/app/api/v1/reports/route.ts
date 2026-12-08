import { authed, body, rateLimit } from "@/server/http";
import { createReport, reportInput } from "@/server/admin";

export const POST = authed(async ({ req, user }) => {
  rateLimit("report:" + user.id, 20, 3600_000);
  await createReport(user.id, await body(req, reportInput));
  return { ok: true };
});
