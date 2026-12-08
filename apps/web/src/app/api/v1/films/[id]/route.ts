import { route, intParam } from "@/server/http";
import { getFilmDetail } from "@/server/tmdb";
import { filmCommunity, myFilmState } from "@/server/diary";

export const GET = route<{ id: string }>(async ({ params, user }) => {
  const id = intParam(params.id);
  const film = await getFilmDetail(id);
  return { film, community: await filmCommunity(id), me: user ? await myFilmState(user.id, id) : null };
});
