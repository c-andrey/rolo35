import { authed, body } from "@/server/http";
import { createLog, logInput } from "@/server/diary";

export const POST = authed(async ({ req, user }) => createLog(user.id, await body(req, logInput)));
