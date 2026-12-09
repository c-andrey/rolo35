import { authed, intParam } from "@/server/http";
import { viewPlay } from "@/server/games";

export const GET = authed<{ id: string }>(async ({ params, user }) => viewPlay(user.id, intParam(params.id)));
