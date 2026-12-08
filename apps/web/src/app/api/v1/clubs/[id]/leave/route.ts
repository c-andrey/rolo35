import { authed, intParam } from "@/server/http";
import { leaveClub } from "@/server/clubs";

export const POST = authed<{ id: string }>(async ({ params, user }) => {
  await leaveClub(user.id, intParam(params.id));
  return { ok: true };
});
