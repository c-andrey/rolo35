import { z } from "zod";
import { authed, body, intParam, notFound } from "@/server/http";
import { closeVoting, markSessionDone, proposeFilm, vote } from "@/server/clubs";

// /club-sessions/:id/{propose,vote,close,done}
export const POST = authed<{ id: string; action: string }>(async ({ req, params, user }) => {
  const id = intParam(params.id);
  switch (params.action) {
    case "propose": {
      const { filmId } = await body(req, z.object({ filmId: z.number().int().positive() }));
      await proposeFilm(user.id, id, filmId);
      return { ok: true };
    }
    case "vote": {
      const b = await body(req, z.object({ filmId: z.number().int().positive(), on: z.boolean() }));
      await vote(user.id, id, b.filmId, b.on);
      return { ok: true };
    }
    case "close":
      return closeVoting(user.id, id);
    case "done":
      await markSessionDone(user.id, id);
      return { ok: true };
    default:
      throw notFound();
  }
});
