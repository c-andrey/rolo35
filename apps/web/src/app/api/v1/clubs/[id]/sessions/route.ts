import { authed, body, intParam } from "@/server/http";
import { createSession, sessionInput } from "@/server/clubs";

export const POST = authed<{ id: string }>(async ({ req, params, user }) => createSession(user.id, intParam(params.id), await body(req, sessionInput)));
