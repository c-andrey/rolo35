import { z } from "zod";
import { authed, body } from "@/server/http";
import { follow } from "@/server/users";

export const POST = authed<{ handle: string }>(async ({ req, params, user }) => {
  const { on } = await body(req, z.object({ on: z.boolean() }));
  return follow(user.id, params.handle, on);
});
