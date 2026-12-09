// Acesso ao TMDB. Toda chamada passa por tmdbGet() (cache em Postgres) e todo filme exibido
// ou referenciado é gravado em `films` (cópia local que alimenta estatísticas e features).
// Sem TMDB_API_KEY, tudo cai no catálogo de demonstração (demo-catalog.ts).
import { eq, inArray, sql as dsql } from "drizzle-orm";
import { GENRES, type FilmDetail, type FilmSummary, type Provider } from "@claquete/shared";
import { db, schema } from "./db";
import { DEMO_FILMS, demoPersonId, type DemoFilm } from "./demo-catalog";
import { notFound } from "./http";

const KEY = process.env.TMDB_API_KEY ?? "";
const BASE = process.env.TMDB_BASE_URL ?? "https://api.themoviedb.org/3";
const LANG = "pt-BR";
const REGION = "BR";
const IMG = "https://image.tmdb.org/t/p";
const FILM_TTL_DAYS = 7;

export const demoMode = () => !KEY;

export const posterUrl = (p: string | null | undefined, size = "w342") => (p ? `${IMG}/${size}${p}` : null);

type FilmRow = typeof schema.films.$inferSelect;

export function toSummary(f: Pick<FilmRow, "id" | "title" | "year" | "posterPath">): FilmSummary {
  return { id: f.id, title: f.title, year: f.year, posterPath: f.posterPath, posterUrl: posterUrl(f.posterPath) };
}

async function tmdbGet<T>(path: string, params: Record<string, string | number | undefined> = {}, ttlSec = 3600): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const cacheKey = url.pathname + url.search;
  const hit = await db.select().from(schema.tmdbCache).where(eq(schema.tmdbCache.key, cacheKey)).limit(1);
  if (hit[0] && hit[0].expiresAt > new Date()) return hit[0].data as T;

  const headers: Record<string, string> = { accept: "application/json" };
  // Aceita tanto a "API Key (v3)" quanto o "Read Access Token (v4)" (JWT, começa com eyJ).
  if (KEY.startsWith("eyJ")) headers.authorization = `Bearer ${KEY}`;
  else url.searchParams.set("api_key", KEY);

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (res.status === 404) throw notFound("Filme não encontrado no TMDB");
  if (!res.ok) {
    if (hit[0]) return hit[0].data as T; // TMDB fora: serve o cache vencido
    throw new Error(`TMDB ${res.status} em ${path}`);
  }
  const data = (await res.json()) as T;
  const expiresAt = new Date(Date.now() + ttlSec * 1000);
  await db
    .insert(schema.tmdbCache)
    .values({ key: cacheKey, data: data as object, expiresAt })
    .onConflictDoUpdate({ target: schema.tmdbCache.key, set: { data: data as object, expiresAt } });
  return data;
}

// ───────── Tipos crus do TMDB (só o que usamos) ─────────

interface TmdbListItem {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
  genre_ids?: number[];
  popularity?: number;
  vote_average?: number;
}
interface TmdbPage {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbListItem[];
}
interface TmdbMovie {
  id: number;
  title: string;
  original_title: string;
  release_date: string;
  runtime: number | null;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  tagline: string;
  genres: { id: number; name: string }[];
  production_countries: { iso_3166_1: string }[];
  spoken_languages: { iso_639_1: string }[];
  vote_average: number;
  popularity: number;
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null; order: number }[];
    crew: { id: number; name: string; job: string; profile_path: string | null }[];
  };
  videos?: { results: { key: string; site: string; type: string; official: boolean; iso_639_1: string }[] };
  "watch/providers"?: { results: Record<string, WatchRegion> };
}
interface WatchRegion {
  link?: string;
  flatrate?: RawProvider[];
  rent?: RawProvider[];
  buy?: RawProvider[];
  free?: RawProvider[];
  ads?: RawProvider[];
}
interface RawProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

const yearOf = (d?: string | null) => (d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null);

function listItemToSummary(r: TmdbListItem): FilmSummary {
  return { id: r.id, title: r.title, year: yearOf(r.release_date), posterPath: r.poster_path, posterUrl: posterUrl(r.poster_path) };
}

function demoSummary(d: DemoFilm): FilmSummary {
  return { id: d.id, title: d.title, year: d.year, posterPath: null, posterUrl: null };
}

function demoRow(d: DemoFilm): typeof schema.films.$inferInsert {
  return {
    id: d.id,
    title: d.title,
    originalTitle: d.originalTitle,
    year: d.year,
    releaseDate: `${d.year}-01-01`,
    runtime: d.runtime,
    posterPath: null,
    backdropPath: null,
    overview: d.overview,
    tagline: d.tagline ?? null,
    genres: d.genres,
    countries: d.countries,
    languages: d.languages,
    directors: d.directors.map((name) => ({ id: demoPersonId(name), name })),
    cast: d.cast.map((name) => ({ id: demoPersonId(name), name })),
    voteAverage: d.vote,
    popularity: d.popularity,
    trailerKey: null,
    source: "demo",
    fetchedAt: new Date(),
  };
}

function movieToRow(m: TmdbMovie): typeof schema.films.$inferInsert {
  const directors = (m.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => ({ id: c.id, name: c.name }));
  const cast = (m.credits?.cast ?? [])
    .sort((a, b) => a.order - b.order)
    .slice(0, 15)
    .map((c) => ({ id: c.id, name: c.name, character: c.character, profilePath: c.profile_path }));
  const vids = m.videos?.results ?? [];
  const trailer =
    vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.iso_639_1 === "pt") ??
    vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
    vids.find((v) => v.site === "YouTube" && v.type === "Trailer");
  return {
    id: m.id,
    title: m.title,
    originalTitle: m.original_title,
    year: yearOf(m.release_date),
    releaseDate: m.release_date || null,
    runtime: m.runtime || null,
    posterPath: m.poster_path,
    backdropPath: m.backdrop_path,
    overview: m.overview ?? "",
    tagline: m.tagline || null,
    genres: m.genres.map((g) => g.id),
    countries: m.production_countries.map((c) => c.iso_3166_1),
    languages: m.spoken_languages.map((l) => l.iso_639_1),
    directors,
    cast,
    voteAverage: m.vote_average,
    popularity: m.popularity,
    trailerKey: trailer?.key ?? null,
    source: "tmdb",
    fetchedAt: new Date(),
  };
}

async function upsertFilm(row: typeof schema.films.$inferInsert) {
  const { id: _id, ...rest } = row;
  void _id;
  await db.insert(schema.films).values(row).onConflictDoUpdate({ target: schema.films.id, set: rest });
}

function providersOf(m: TmdbMovie | null): { providers: Provider[]; link: string | null } {
  const br = m?.["watch/providers"]?.results?.[REGION];
  if (!br) return { providers: [], link: null };
  const out: Provider[] = [];
  const seen = new Set<string>();
  for (const type of ["flatrate", "free", "ads", "rent", "buy"] as const) {
    for (const p of br[type] ?? []) {
      const k = `${type}:${p.provider_id}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path ? `${IMG}/w92${p.logo_path}` : null, type });
    }
  }
  return { providers: out, link: br.link ?? null };
}

async function fetchMovie(id: number) {
  return tmdbGet<TmdbMovie>(`/movie/${id}`, { language: LANG, append_to_response: "credits,videos,watch/providers", include_video_language: "pt,en,null" }, 3 * 86400);
}

/**
 * Garante que o filme existe em `films` (antes de qualquer FK) e devolve a linha.
 * Atualiza do TMDB quando a cópia tem mais de FILM_TTL_DAYS ou veio do modo demo.
 */
export async function ensureFilm(id: number): Promise<FilmRow> {
  const [row] = await db.select().from(schema.films).where(eq(schema.films.id, id)).limit(1);
  const stale = !row || (!demoMode() && (row.source === "demo" || Date.now() - row.fetchedAt.getTime() > FILM_TTL_DAYS * 864e5));
  if (row && !stale) return row;
  if (demoMode()) {
    const d = DEMO_FILMS.find((f) => f.id === id);
    if (!d) throw notFound("Filme não encontrado");
    await upsertFilm(demoRow(d));
  } else {
    try {
      await upsertFilm(movieToRow(await fetchMovie(id)));
    } catch (e) {
      if (row) return row; // TMDB fora: segue com a cópia local
      throw e;
    }
  }
  const [fresh] = await db.select().from(schema.films).where(eq(schema.films.id, id)).limit(1);
  return fresh;
}

export async function getFilmDetail(id: number): Promise<FilmDetail> {
  const row = await ensureFilm(id);
  let movie: TmdbMovie | null = null;
  if (!demoMode() && row.source === "tmdb") {
    try {
      movie = await fetchMovie(id);
    } catch {
      movie = null;
    }
  }
  const { providers, link } = providersOf(movie);
  return {
    ...toSummary(row),
    originalTitle: row.originalTitle,
    overview: row.overview,
    tagline: row.tagline,
    runtime: row.runtime,
    releaseDate: row.releaseDate,
    backdropUrl: posterUrl(row.backdropPath, "w1280"),
    genres: row.genres.map((g) => ({ id: g, name: GENRES[g] ?? String(g) })),
    countries: row.countries,
    languages: row.languages,
    directors: row.directors.map((d) => ({ ...d, job: "Direção" })),
    cast: row.cast,
    voteAverage: row.voteAverage,
    trailerKey: row.trailerKey,
    providers,
    providersLink: link,
  };
}

export async function searchFilms(q: string, page = 1): Promise<{ results: FilmSummary[]; totalPages: number }> {
  const term = q.trim();
  if (!term) return { results: [], totalPages: 0 };
  if (demoMode()) {
    const n = norm(term);
    const results = DEMO_FILMS.filter((f) => norm(f.title).includes(n) || norm(f.originalTitle).includes(n) || f.directors.some((d) => norm(d).includes(n)))
      .sort((a, b) => b.popularity - a.popularity)
      .map(demoSummary);
    return { results, totalPages: 1 };
  }
  const data = await tmdbGet<TmdbPage>("/search/movie", { query: term, language: LANG, region: REGION, page, include_adult: "false" }, 6 * 3600);
  return { results: data.results.map(listItemToSummary), totalPages: data.total_pages };
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export async function trending(): Promise<FilmSummary[]> {
  if (demoMode()) return [...DEMO_FILMS].sort((a, b) => b.popularity - a.popularity).slice(0, 20).map(demoSummary);
  const data = await tmdbGet<TmdbPage>("/trending/movie/week", { language: LANG }, 6 * 3600);
  return data.results.map(listItemToSummary);
}

export async function nowPlaying(): Promise<FilmSummary[]> {
  if (demoMode()) return DEMO_FILMS.filter((f) => f.year >= 2014).slice(0, 12).map(demoSummary);
  const data = await tmdbGet<TmdbPage>("/movie/now_playing", { language: LANG, region: REGION }, 12 * 3600);
  return data.results.map(listItemToSummary);
}

export interface DiscoverOpts {
  genres?: number[];
  maxRuntime?: number;
  providers?: number[];
  page?: number;
}

/** Descoberta para o "Pra hoje". Gêneros combinados com OU (|). */
export async function discover(o: DiscoverOpts): Promise<(FilmSummary & { genres: number[]; vote: number })[]> {
  if (demoMode()) {
    return DEMO_FILMS.filter(
      (f) => (!o.genres?.length || f.genres.some((g) => o.genres!.includes(g))) && (!o.maxRuntime || f.runtime <= o.maxRuntime),
    )
      .sort((a, b) => b.vote - a.vote)
      .map((d) => ({ ...demoSummary(d), genres: d.genres, vote: d.vote }));
  }
  const data = await tmdbGet<TmdbPage>(
    "/discover/movie",
    {
      language: LANG,
      region: REGION,
      sort_by: "vote_average.desc",
      "vote_count.gte": 400,
      with_genres: o.genres?.join("|"),
      "with_runtime.lte": o.maxRuntime,
      "with_runtime.gte": o.maxRuntime ? 40 : undefined,
      with_watch_providers: o.providers?.length ? o.providers.join("|") : undefined,
      watch_region: o.providers?.length ? REGION : undefined,
      with_watch_monetization_types: o.providers?.length ? "flatrate" : undefined,
      page: o.page ?? 1,
    },
    24 * 3600,
  );
  return data.results.map((r) => ({ ...listItemToSummary(r), genres: r.genre_ids ?? [], vote: r.vote_average ?? 0 }));
}

/** Provedores BR de vários filmes de uma vez (para filtrar a watchlist pelo que a pessoa assina). */
export async function providerIdsFor(filmIds: number[]): Promise<Map<number, number[]>> {
  const out = new Map<number, number[]>();
  if (demoMode()) return out;
  await Promise.all(
    filmIds.slice(0, 40).map(async (id) => {
      try {
        const m = await fetchMovie(id);
        out.set(id, providersOf(m).providers.filter((p) => p.type === "flatrate" || p.type === "free" || p.type === "ads").map((p) => p.id));
      } catch {
        /* ignora */
      }
    }),
  );
  return out;
}

export async function filmsByIds(ids: number[]) {
  if (!ids.length) return [];
  return db.select().from(schema.films).where(inArray(schema.films.id, ids));
}

/** Pré-carrega o catálogo demo inteiro (seed / testes). */
export async function loadDemoCatalog() {
  for (const d of DEMO_FILMS) await upsertFilm(demoRow(d));
  await db.execute(dsql`select 1`);
}

// ───────── Minijogos (server/games.ts) ─────────

export const imageUrl = posterUrl;

/** Filmes bem conhecidos (muitos votos no TMDB): base dos desafios. Ordem estável no dia (cache de 1 dia). */
export async function gamePool(pages = 10): Promise<FilmSummary[]> {
  if (demoMode()) return [...DEMO_FILMS].sort((a, b) => b.popularity - a.popularity).map(demoSummary);
  const all: FilmSummary[] = [];
  for (let page = 1; page <= pages; page++) {
    const data = await tmdbGet<TmdbPage>(
      "/discover/movie",
      { language: LANG, sort_by: "vote_count.desc", "vote_count.gte": 3000, include_adult: "false", page },
      86400,
    );
    all.push(...data.results.map(listItemToSummary));
    if (page >= data.total_pages) break;
  }
  return all;
}

/** Fotos de cena sem texto (backdrops sem idioma), da mais votada para a menos. */
export async function movieStills(id: number): Promise<string[]> {
  const data = await tmdbGet<{ backdrops: { file_path: string; vote_average: number; vote_count: number }[] }>(
    `/movie/${id}/images`,
    { include_image_language: "null" },
    7 * 86400,
  );
  return [...data.backdrops].sort((a, b) => b.vote_count - a.vote_count || b.vote_average - a.vote_average).map((b) => b.file_path);
}

export async function movieCredits(id: number) {
  const data = await tmdbGet<{
    cast: { id: number; name: string; character: string; order: number; profile_path: string | null }[];
    crew: { id: number; name: string; job: string; profile_path: string | null }[];
  }>(`/movie/${id}/credits`, { language: LANG }, 7 * 86400);
  return {
    cast: [...data.cast].sort((a, b) => a.order - b.order),
    directors: data.crew.filter((c) => c.job === "Director"),
  };
}

/** Filmes que a pessoa dirigiu (já lançados e com votos suficientes para não serem curtas obscuros). */
export async function directedFilms(personId: number) {
  const [person, credits] = await Promise.all([
    tmdbGet<{ id: number; name: string; profile_path: string | null }>(`/person/${personId}`, { language: LANG }, 7 * 86400),
    tmdbGet<{
      crew: { id: number; title: string; original_title: string; release_date?: string; job: string; vote_average: number; vote_count: number; poster_path: string | null }[];
    }>(`/person/${personId}/movie_credits`, { language: LANG }, 7 * 86400),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set<number>();
  const films = credits.crew
    .filter((c) => c.job === "Director" && c.release_date && c.release_date <= today && c.vote_count >= 80)
    .filter((c) => !seen.has(c.id) && seen.add(c.id))
    .map((c) => ({
      id: c.id,
      title: c.title,
      originalTitle: c.original_title,
      year: Number(c.release_date!.slice(0, 4)),
      vote: Math.round(c.vote_average * 10) / 10,
      posterPath: c.poster_path,
    }))
    .sort((a, b) => a.year - b.year);
  return { id: person.id, name: person.name, profilePath: person.profile_path, films };
}
