import { route, authed, body, intParam } from "@/server/http";
import { deleteList, getList, listInput, updateList } from "@/server/collections";

export const GET = route<{ id: string }>(async ({ params, user }) => ({ list: await getList(intParam(params.id), user?.id ?? null) }));
export const PATCH = authed<{ id: string }>(async ({ req, params, user }) => {
  await updateList(user.id, intParam(params.id), await body(req, listInput.partial()));
  return { ok: true };
});
export const DELETE = authed<{ id: string }>(async ({ params, user }) => {
  await deleteList(user.id, intParam(params.id));
  return { ok: true };
});
