import { z } from "zod";
import { authed, body, intParam } from "@/server/http";
import { addToList, reorderList } from "@/server/collections";

export const POST = authed<{ id: string }>(async ({ req, params, user }) => {
  const b = await body(req, z.object({ filmId: z.number().int().positive(), note: z.string().max(1000).nullable().optional() }));
  await addToList(user.id, intParam(params.id), b.filmId, b.note);
  return { ok: true };
});
export const PUT = authed<{ id: string }>(async ({ req, params, user }) => {
  const b = await body(req, z.object({ filmIds: z.array(z.number().int().positive()).max(1000) }));
  await reorderList(user.id, intParam(params.id), b.filmIds);
  return { ok: true };
});
