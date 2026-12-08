import { authed, intParam } from "@/server/http";
import { getClub } from "@/server/clubs";

export const GET = authed<{ id: string }>(async ({ params, user }) => ({ club: await getClub(user.id, intParam(params.id)) }));
