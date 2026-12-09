import { authed, intParam } from "@/server/http";
import { finishGame } from "@/server/games";
import { withXp } from "@/server/game";

/** Desistir, ou fim do tempo da Filmografia. */
export const POST = authed<{ id: string }>(async ({ params, user }) => {
  const { result, gain } = await withXp(user.id, () => finishGame(user.id, intParam(params.id)));
  return { view: result, xp: result.mode === "daily" ? gain : undefined };
});
