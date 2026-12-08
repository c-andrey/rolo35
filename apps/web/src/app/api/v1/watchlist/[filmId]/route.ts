import { z } from "zod";
import { authed, body, intParam } from "@/server/http";
import { setWatchlist } from "@/server/collections";

export const PUT = authed<{ filmId: string }>(async ({ req, params, user }) => {
  const { on } = await body(req, z.object({ on: z.boolean() }));
  return setWatchlist(user.id, intParam(params.filmId), on);
});
