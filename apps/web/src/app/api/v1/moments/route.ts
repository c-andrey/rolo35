import { withXp } from "@/server/game";
import { authed, body } from "@/server/http";
import { addMoment, momentInput } from "@/server/collections";

export const POST = authed(async ({ req, user }) => {
  const input = await body(req, momentInput);
  const { result, gain } = await withXp(user.id, () => addMoment(user.id, input));
  return { ...(result as object), xp: gain };
});
