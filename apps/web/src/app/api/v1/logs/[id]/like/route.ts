import { z } from "zod";
import { authed, body, intParam } from "@/server/http";
import { toggleLike } from "@/server/diary";

export const POST = authed<{ id: string }>(async ({ req, params, user }) => {
  const { on } = await body(req, z.object({ on: z.boolean() }));
  return toggleLike(user.id, intParam(params.id), on);
});
