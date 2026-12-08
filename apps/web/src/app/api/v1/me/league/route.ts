import { authed } from "@/server/http";
import { league } from "@/server/game";

export const GET = authed(async ({ user }) => ({ league: await league(user.id) }));
