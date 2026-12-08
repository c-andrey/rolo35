import { authed, body, route } from "@/server/http";
import { createList, listInput, recentLists } from "@/server/collections";

export const GET = route(async () => ({ lists: await recentLists(24) }));
export const POST = authed(async ({ req, user }) => createList(user.id, await body(req, listInput)));
