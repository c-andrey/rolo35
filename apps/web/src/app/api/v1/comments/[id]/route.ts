import { authed, intParam } from "@/server/http";
import { deleteComment } from "@/server/diary";

export const DELETE = authed<{ id: string }>(async ({ params, user }) => {
  await deleteComment(user.id, intParam(params.id), user.role === "admin");
  return { ok: true };
});
