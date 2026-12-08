import { z } from "zod";
import { authed, body } from "@/server/http";
import { joinClub } from "@/server/clubs";

export const POST = authed(async ({ req, user }) => {
  const { code } = await body(req, z.object({ code: z.string().min(4).max(20) }));
  return joinClub(user.id, code);
});
