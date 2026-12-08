import { authed, query } from "@/server/http";
import { feed } from "@/server/diary";

export const GET = authed(async ({ req, user }) => ({ items: await feed(user.id, Number(query(req).get("page") ?? 1) || 1) }));
