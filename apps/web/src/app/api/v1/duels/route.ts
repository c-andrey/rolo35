import { z } from "zod";
import { authed, body } from "@/server/http";
import { recordDuel } from "@/server/duels";

export const POST = authed(async ({ req, user }) => {
  const b = await body(req, z.object({ winnerId: z.number().int().positive(), loserId: z.number().int().positive() }));
  return recordDuel(user.id, b.winnerId, b.loserId);
});
