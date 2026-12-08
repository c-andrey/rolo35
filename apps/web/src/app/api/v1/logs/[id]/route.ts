import { route, authed, body, intParam } from "@/server/http";
import { deleteLog, getLog, logInput, updateLog } from "@/server/diary";

export const GET = route<{ id: string }>(async ({ params, user }) => ({ log: await getLog(intParam(params.id), user?.id ?? null) }));
export const PATCH = authed<{ id: string }>(async ({ req, params, user }) =>
  updateLog(user.id, intParam(params.id), await body(req, logInput.partial().omit({ filmId: true }))),
);
export const DELETE = authed<{ id: string }>(async ({ params, user }) => {
  await deleteLog(user.id, intParam(params.id), user.role === "admin");
  return { ok: true };
});
