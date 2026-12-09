import { authed, body } from "@/server/http";
import { gameKey, startGame, startInput } from "@/server/games";

/** Começa (ou retoma) o desafio do dia, ou um treino novo. */
export const POST = authed<{ game: string }>(async ({ req, params, user }) => {
  const { mode } = await body(req, startInput);
  return startGame(user.id, gameKey.parse(params.game), mode);
});
