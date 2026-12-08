import { authed, intParam } from "@/server/http";
import { removeFromList } from "@/server/collections";

export const DELETE = authed<{ id: string; filmId: string }>(async ({ params, user }) => {
  await removeFromList(user.id, intParam(params.id), intParam(params.filmId, "filmId"));
  return { ok: true };
});
