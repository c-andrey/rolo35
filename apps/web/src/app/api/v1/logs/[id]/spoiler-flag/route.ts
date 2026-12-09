import { authed, intParam, rateLimit } from "@/server/http";
import { flagSpoiler } from "@/server/spoilers";

/** Leitor avisa que a resenha tem spoiler (3 avisos de pessoas diferentes escondem até a moderação decidir). */
export const POST = authed<{ id: string }>(async ({ params, user }) => {
  rateLimit("spoiler-flag:" + user.id, 30, 3600_000);
  return flagSpoiler(user.id, intParam(params.id));
});
