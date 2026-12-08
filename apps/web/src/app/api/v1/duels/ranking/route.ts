import { authed } from "@/server/http";
import { ranking } from "@/server/duels";

export const GET = authed(async ({ user }) => ({ ranking: await ranking(user.id) }));
