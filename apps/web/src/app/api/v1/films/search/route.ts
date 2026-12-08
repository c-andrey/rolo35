import { route, query } from "@/server/http";
import { searchFilms } from "@/server/tmdb";

export const GET = route(async ({ req }) => {
  const q = query(req);
  return searchFilms(q.get("q") ?? "", Number(q.get("page") ?? 1) || 1);
});
