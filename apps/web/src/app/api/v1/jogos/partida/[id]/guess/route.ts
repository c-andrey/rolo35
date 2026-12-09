import { authed, body, intParam, rateLimit } from "@/server/http";
import { guessGame, guessInput, viewPlay } from "@/server/games";
import { withXp } from "@/server/game";

/** Um palpite. No desafio do dia, a resposta traz o XP ganho quando a partida termina. */
export const POST = authed<{ id: string }>(async ({ req, params, user }) => {
  rateLimit("game-guess:" + user.id, 300, 600_000);
  const id = intParam(params.id);
  const input = await body(req, guessInput);
  const before = await viewPlay(user.id, id);
  if (before.mode !== "daily" || before.status !== "playing") return guessGame(user.id, id, input);
  const { result, gain } = await withXp(user.id, () => guessGame(user.id, id, input));
  return { ...result, xp: result.view.status !== "playing" ? gain : undefined };
});
