import { authed, intParam } from "@/server/http";
import { deleteMoment } from "@/server/collections";

export const DELETE = authed<{ id: string }>(async ({ params, user }) => {
  await deleteMoment(user.id, intParam(params.id), user.role === "admin");
  return { ok: true };
});
