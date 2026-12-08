import { authed } from "@/server/http";
import { nextPair } from "@/server/duels";

export const GET = authed(async ({ user }) => ({ pair: await nextPair(user.id) }));
