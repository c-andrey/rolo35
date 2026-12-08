import { authed, body } from "@/server/http";
import { createLog, logInput } from "@/server/diary";
import { withXp } from "@/server/game";

export const POST = authed(async ({ req, user }) => {
  const input = await body(req, logInput);
  const { result, gain } = await withXp(user.id, () => createLog(user.id, input));
  return { ...(result as object), xp: gain };
});
