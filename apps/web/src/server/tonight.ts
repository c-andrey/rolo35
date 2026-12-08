// "Pra hoje": recomendação para AGORA, a partir do humor, do tempo disponível e dos streamings
// que a pessoa assina. Prioriza a própria watchlist; completa com descoberta do TMDB.
import { MOODS_BEFORE, GENRES, type FilmSummary } from "@claquete/shared";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { discover, posterUrl, providerIdsFor } from "./tmdb";

export interface TonightOpts {
  mood?: string;
  maxMinutes?: number;
  onlyMyProviders?: boolean;
  company?: "sozinho" | "casal" | "amigos" | "familia";
}

const COMPANY_GENRES: Record<string, number[]> = {
  casal: [10749, 35, 18],
  amigos: [35, 27, 28, 53],
  familia: [16, 10751, 12],
};

export async function tonight(userId: string, providers: number[], o: TonightOpts) {
  const mood = MOODS_BEFORE.find((m) => m.key === o.mood);
  const wantGenres = [...new Set([...(mood?.genres ?? []), ...(o.company && o.company !== "sozinho" ? COMPANY_GENRES[o.company] : [])])];
  const maxMin = o.maxMinutes && o.maxMinutes >= 60 ? o.maxMinutes : undefined;

  // 1) watchlist que cabe no tempo e combina com o humor
  const wl = await db.execute<{ id: number; title: string; year: number | null; poster_path: string | null; runtime: number | null; genres: number[] }>(dsql`
    select f.id, f.title, f.year, f.poster_path, f.runtime, f.genres from watchlist w join films f on f.id = w.film_id
    where w.user_id = ${userId} and (${maxMin ?? null}::int is null or f.runtime is null or f.runtime <= ${maxMin ?? null}::int)`);
  let fromWatchlist = wl.map((f) => ({
    film: { id: f.id, title: f.title, year: f.year, posterPath: f.poster_path, posterUrl: posterUrl(f.poster_path) } as FilmSummary,
    runtime: f.runtime,
    score: wantGenres.length ? f.genres.filter((g) => wantGenres.includes(g)).length : 1,
    why: reason(f.genres, wantGenres, true),
  }));
  if (wantGenres.length) fromWatchlist = fromWatchlist.filter((f) => f.score > 0);
  if (o.onlyMyProviders && providers.length) {
    const prov = await providerIdsFor(fromWatchlist.map((f) => f.film.id));
    if (prov.size) fromWatchlist = fromWatchlist.filter((f) => (prov.get(f.film.id) ?? []).some((p) => providers.includes(p)));
  }
  fromWatchlist.sort((a, b) => b.score - a.score || Math.random() - 0.5);

  // 2) descoberta: bem avaliados, que eu não vi
  const seen = new Set(
    (await db.execute<{ film_id: number }>(dsql`select distinct film_id from logs where user_id = ${userId}`)).map((r) => r.film_id),
  );
  const wlIds = new Set(fromWatchlist.map((f) => f.film.id));
  const disc = await discover({ genres: wantGenres, maxRuntime: maxMin, providers: o.onlyMyProviders ? providers : undefined, page: 1 + Math.floor(Math.random() * 2) });
  const discovered = disc
    .filter((f) => !seen.has(f.id) && !wlIds.has(f.id))
    .sort(() => Math.random() - 0.5)
    .slice(0, 12)
    .map((f) => ({ film: { id: f.id, title: f.title, year: f.year, posterPath: f.posterPath, posterUrl: f.posterUrl }, why: reason(f.genres, wantGenres, false) }));

  return { mood: mood ?? null, fromWatchlist: fromWatchlist.slice(0, 8), discovered };
}

function reason(genres: number[], want: number[], inWatchlist: boolean) {
  const match = genres.filter((g) => want.includes(g)).map((g) => GENRES[g]).filter(Boolean);
  const parts = [];
  if (inWatchlist) parts.push("está na sua watchlist");
  if (match.length) parts.push(match.slice(0, 2).join(" + ").toLowerCase() + " combina com o momento");
  return parts.join(" · ") || "bem avaliado pela crítica";
}
