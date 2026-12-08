import { authed } from "@/server/http";
import { progress } from "@/server/game";

export const GET = authed(async ({ user }) => progress(user.id));
