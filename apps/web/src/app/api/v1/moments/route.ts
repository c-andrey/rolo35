import { authed, body } from "@/server/http";
import { addMoment, momentInput } from "@/server/collections";

export const POST = authed(async ({ req, user }) => addMoment(user.id, await body(req, momentInput)));
