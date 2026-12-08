import { authed } from "@/server/http";
import { claimMission } from "@/server/game";

/** Resgata o XP de uma missão da semana já concluída. */
export const POST = authed<{ key: string }>(async ({ user, params }) => claimMission(user.id, params.key));
