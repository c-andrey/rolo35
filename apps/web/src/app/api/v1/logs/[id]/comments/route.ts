import { z } from "zod";
import { route, authed, body, intParam } from "@/server/http";
import { addComment, listComments } from "@/server/diary";

export const GET = route<{ id: string }>(async ({ params }) => ({ comments: await listComments(intParam(params.id)) }));
export const POST = authed<{ id: string }>(async ({ req, params, user }) => {
  const { body: text } = await body(req, z.object({ body: z.string().min(1).max(2000) }));
  return addComment(user.id, intParam(params.id), text);
});
