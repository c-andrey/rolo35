import { z } from "zod";
import { DIMENSIONS, MOODS_AFTER, MOODS_BEFORE, VENUES, type LogEntry } from "@claquete/shared";
import { sql as dsql, type SQL } from "drizzle-orm";
import { db } from "./db";
import { badRequest, forbidden, notFound } from "./http";
import { ensureFilm, posterUrl } from "./tmdb";
import { ensureElo } from "./duels";
import { queueSpoilerCheck } from "./spoilers";

const dimKeys = DIMENSIONS.map((d) => d.key) as [string, ...string[]];

export const logInput = z.object({
  filmId: z.number().int().positive(),
  watchedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  liked: z.boolean().optional(),
  rewatch: z.boolean().optional(),
  review: z.string().max(10000).nullable().optional(),
  spoilers: z.boolean().optional(),
  moodBefore: z.enum(MOODS_BEFORE.map((m) => m.key) as [string, ...string[]]).nullable().optional(),
  moodAfter: z.enum(MOODS_AFTER.map((m) => m.key) as [string, ...string[]]).nullable().optional(),
  dims: z.partialRecord(z.enum(dimKeys), z.number().int().min(1).max(5)).optional(),
  venue: z.enum(VENUES.map((v) => v.key) as [string, ...string[]]).nullable().optional(),
});
export type LogInput = z.infer<typeof logInput>;

function checkDate(d: string) {
  const t = Date.parse(d + "T12:00:00Z");
  if (Number.isNaN(t)) throw badRequest("Data inválida");
  if (t > Date.now() + 2 * 864e5) throw badRequest("A data não pode estar no futuro");
  if (t < Date.parse("1888-01-01")) throw badRequest("Data inválida");
}

export async function createLog(userId: string, input: LogInput) {
  checkDate(input.watchedOn);
  await ensureFilm(input.filmId);
  const review = input.review?.trim() || null;
  const [row] = await db.execute<{ id: number }>(dsql`
    insert into logs (user_id, film_id, watched_on, rating, liked, rewatch, review, spoilers, mood_before, mood_after, dims, venue)
    values (${userId}, ${input.filmId}, ${input.watchedOn}, ${input.rating ?? null}, ${input.liked ?? false},
      ${input.rewatch ?? (await hasLogged(userId, input.filmId))}, ${review}, ${input.spoilers ?? false},
      ${input.moodBefore ?? null}, ${input.moodAfter ?? null}, ${JSON.stringify(input.dims ?? {})}::jsonb, ${input.venue ?? null})
    returning id`);
  // assistiu → sai da watchlist e entra no pool de duelos
  await db.execute(dsql`delete from watchlist where user_id = ${userId} and film_id = ${input.filmId}`);
  await ensureElo(userId, input.filmId, input.rating ?? null);
  if (review) await queueSpoilerCheck(Number(row.id));
  return { id: Number(row.id) };
}

async function hasLogged(userId: string, filmId: number) {
  const r = await db.execute(dsql`select 1 from logs where user_id = ${userId} and film_id = ${filmId} limit 1`);
  return r.length > 0;
}

export async function updateLog(userId: string, id: number, input: Partial<LogInput>) {
  const [own] = await db.execute<{ user_id: string }>(dsql`select user_id from logs where id = ${id}`);
  if (!own) throw notFound("Registro não encontrado");
  if (own.user_id !== userId) throw forbidden();
  if (input.watchedOn) checkDate(input.watchedOn);
  const sets: SQL[] = [];
  if (input.watchedOn !== undefined) sets.push(dsql`watched_on = ${input.watchedOn}`);
  if (input.rating !== undefined) sets.push(dsql`rating = ${input.rating}`);
  if (input.liked !== undefined) sets.push(dsql`liked = ${input.liked}`);
  if (input.rewatch !== undefined) sets.push(dsql`rewatch = ${input.rewatch}`);
  if (input.review !== undefined) sets.push(dsql`review = ${input.review?.trim() || null}`);
  if (input.spoilers !== undefined) sets.push(dsql`spoilers = ${input.spoilers}`);
  if (input.moodBefore !== undefined) sets.push(dsql`mood_before = ${input.moodBefore}`);
  if (input.moodAfter !== undefined) sets.push(dsql`mood_after = ${input.moodAfter}`);
  if (input.dims !== undefined) sets.push(dsql`dims = ${JSON.stringify(input.dims)}::jsonb`);
  if (input.venue !== undefined) sets.push(dsql`venue = ${input.venue}`);
  if (sets.length) await db.execute(dsql`update logs set ${dsql.join(sets, dsql`, `)} where id = ${id}`);
  if (input.review !== undefined || input.spoilers !== undefined) await queueSpoilerCheck(id);
  return { id };
}

export async function deleteLog(userId: string, id: number, isAdmin = false) {
  const [own] = await db.execute<{ user_id: string }>(dsql`select user_id from logs where id = ${id}`);
  if (!own) throw notFound("Registro não encontrado");
  if (own.user_id !== userId && !isAdmin) throw forbidden();
  await db.execute(dsql`delete from logs where id = ${id}`);
}

type LogRow = {
  id: number;
  watched_on: string;
  rating: number | null;
  liked: boolean;
  rewatch: boolean;
  review: string | null;
  spoilers: boolean;
  spoiler_ai: string | null;
  spoiler_ai_reason: string | null;
  spoiler_ai_by: string | null;
  mood_before: string | null;
  mood_after: string | null;
  dims: Record<string, number>;
  venue: string | null;
  created_at: Date;
  u_id: string;
  u_handle: string;
  u_name: string;
  u_bio: string | null;
  u_color: string;
  f_id: number;
  f_title: string;
  f_year: number | null;
  f_poster: string | null;
  likes: number;
  liked_by_me: boolean;
  comments: number;
};

/** Quem vê a resenha escondida: marcação do autor, veredito da IA, ou análise ainda pendente (menos para o próprio autor). */
function spoilerState(r: LogRow, viewerId: string | null): Pick<LogEntry, "spoilers" | "spoilerBy" | "spoilerReason"> {
  if (r.spoilers) return { spoilers: true, spoilerBy: "author", spoilerReason: null };
  if (r.spoiler_ai === "spoiler")
    return { spoilers: true, spoilerBy: r.spoiler_ai_by === "community" ? "community" : "ai", spoilerReason: r.spoiler_ai_reason };
  if (r.spoiler_ai === "pending" && r.u_id !== viewerId) return { spoilers: true, spoilerBy: "pending", spoilerReason: null };
  return { spoilers: false, spoilerBy: null, spoilerReason: null };
}

function mapLog(r: LogRow, viewerId: string | null): LogEntry {
  return {
    id: Number(r.id),
    user: { id: r.u_id, handle: r.u_handle, displayName: r.u_name, bio: r.u_bio, avatarColor: r.u_color },
    film: { id: r.f_id, title: r.f_title, year: r.f_year, posterPath: r.f_poster, posterUrl: posterUrl(r.f_poster) },
    watchedOn: typeof r.watched_on === "string" ? r.watched_on : new Date(r.watched_on).toISOString().slice(0, 10),
    rating: r.rating,
    liked: r.liked,
    rewatch: r.rewatch,
    review: r.review,
    ...spoilerState(r, viewerId),
    moodBefore: r.mood_before,
    moodAfter: r.mood_after,
    dims: r.dims ?? {},
    venue: r.venue,
    likes: r.likes,
    likedByMe: r.liked_by_me,
    comments: r.comments,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

/** Consulta base de registros com autor, filme e contadores. `where` recebe aliases l (logs), u, f. */
export async function queryLogs(where: SQL, viewerId: string | null, opts: { limit?: number; offset?: number; order?: SQL } = {}) {
  const rows = await db.execute<LogRow>(dsql`
    select l.id, l.watched_on::text as watched_on, l.rating, l.liked, l.rewatch, l.review, l.spoilers, l.spoiler_ai, l.spoiler_ai_reason, l.spoiler_ai_by, l.mood_before, l.mood_after,
      l.dims, l.venue, l.created_at,
      u.id as u_id, u.handle as u_handle, u.display_name as u_name, u.bio as u_bio, u.avatar_color as u_color,
      f.id as f_id, f.title as f_title, f.year as f_year, f.poster_path as f_poster,
      (select count(*)::int from log_likes ll where ll.log_id = l.id) as likes,
      exists(select 1 from log_likes ll where ll.log_id = l.id and ll.user_id = ${viewerId}) as liked_by_me,
      (select count(*)::int from log_comments c where c.log_id = l.id and c.hidden_at is null) as comments
    from logs l
    join users u on u.id = l.user_id
    join films f on f.id = l.film_id
    where l.hidden_at is null and u.banned_at is null and (${where})
    order by ${opts.order ?? dsql`l.watched_on desc, l.id desc`}
    limit ${opts.limit ?? 30} offset ${opts.offset ?? 0}`);
  return rows.map((r) => mapLog(r, viewerId));
}

export async function getLog(id: number, viewerId: string | null) {
  const [log] = await queryLogs(dsql`l.id = ${id}`, viewerId, { limit: 1 });
  if (!log) throw notFound("Registro não encontrado");
  return log;
}

export function userDiary(userId: string, viewerId: string | null, page = 1) {
  return queryLogs(dsql`l.user_id = ${userId}`, viewerId, { limit: 50, offset: (page - 1) * 50 });
}

/** Feed: registros de quem eu sigo (e os meus), mais recentes primeiro. */
export function feed(viewerId: string, page = 1) {
  return queryLogs(
    dsql`(l.user_id = ${viewerId} or l.user_id in (select followee_id from follows where follower_id = ${viewerId}))`,
    viewerId,
    { limit: 30, offset: (page - 1) * 30, order: dsql`l.created_at desc` },
  );
}

/** Resenhas recentes de toda a comunidade (para quem ainda não segue ninguém). */
export function recentReviews(viewerId: string | null, limit = 20) {
  return queryLogs(dsql`l.review is not null and not l.spoilers and l.spoiler_ai is distinct from 'spoiler' and l.spoiler_ai is distinct from 'pending'`, viewerId, { limit, order: dsql`l.created_at desc` });
}

export function filmReviews(filmId: number, viewerId: string | null, sort: "popular" | "recent" = "popular") {
  return queryLogs(dsql`l.film_id = ${filmId} and l.review is not null`, viewerId, {
    limit: 30,
    order: sort === "popular" ? dsql`likes desc, l.created_at desc` : dsql`l.created_at desc`,
  });
}

export async function toggleLike(userId: string, logId: number, on: boolean) {
  await getLog(logId, userId);
  if (on) await db.execute(dsql`insert into log_likes (log_id, user_id) values (${logId}, ${userId}) on conflict do nothing`);
  else await db.execute(dsql`delete from log_likes where log_id = ${logId} and user_id = ${userId}`);
  const [c] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from log_likes where log_id = ${logId}`);
  return { liked: on, likes: c.n };
}

export async function listComments(logId: number) {
  const rows = await db.execute<{ id: number; body: string; created_at: Date; u_id: string; handle: string; display_name: string; bio: string | null; avatar_color: string }>(dsql`
    select c.id, c.body, c.created_at, u.id as u_id, u.handle, u.display_name, u.bio, u.avatar_color
    from log_comments c join users u on u.id = c.user_id
    where c.log_id = ${logId} and c.hidden_at is null and u.banned_at is null order by c.created_at asc limit 300`);
  return rows.map((r) => ({
    id: Number(r.id),
    body: r.body,
    createdAt: new Date(r.created_at).toISOString(),
    user: { id: r.u_id, handle: r.handle, displayName: r.display_name, bio: r.bio, avatarColor: r.avatar_color },
  }));
}

export async function addComment(userId: string, logId: number, body: string) {
  await getLog(logId, userId);
  const text = body.trim();
  if (!text) throw badRequest("Comentário vazio");
  const [r] = await db.execute<{ id: number }>(dsql`insert into log_comments (log_id, user_id, body) values (${logId}, ${userId}, ${text.slice(0, 2000)}) returning id`);
  return { id: Number(r.id) };
}

export async function deleteComment(userId: string, id: number, isAdmin = false) {
  const [c] = await db.execute<{ user_id: string; log_owner: string }>(dsql`select c.user_id, l.user_id as log_owner from log_comments c join logs l on l.id = c.log_id where c.id = ${id}`);
  if (!c) throw notFound();
  if (c.user_id !== userId && c.log_owner !== userId && !isAdmin) throw forbidden();
  await db.execute(dsql`delete from log_comments where id = ${id}`);
}

/** Estado do usuário em relação a um filme (botões da página do filme). */
export async function myFilmState(userId: string, filmId: number) {
  const [s] = await db.execute<{ watched: boolean; in_watchlist: boolean; last_rating: number | null; liked: boolean; times: number }>(dsql`
    select exists(select 1 from logs where user_id = ${userId} and film_id = ${filmId}) as watched,
      exists(select 1 from watchlist where user_id = ${userId} and film_id = ${filmId}) as in_watchlist,
      (select rating from logs where user_id = ${userId} and film_id = ${filmId} and rating is not null order by watched_on desc, id desc limit 1) as last_rating,
      coalesce((select bool_or(liked) from logs where user_id = ${userId} and film_id = ${filmId}), false) as liked,
      (select count(*)::int from logs where user_id = ${userId} and film_id = ${filmId}) as times`);
  return { watched: s.watched, inWatchlist: s.in_watchlist, lastRating: s.last_rating, liked: s.liked, times: s.times };
}

/** Estatísticas da comunidade para a página do filme, incluindo as features próprias. */
export async function filmCommunity(filmId: number) {
  const [s] = await db.execute<{ watched: number; avg: number | null; likes: number; reviews: number }>(dsql`
    select count(distinct user_id)::int as watched, avg(rating)::float as avg,
      count(distinct user_id) filter (where liked)::int as likes,
      count(*) filter (where review is not null and hidden_at is null)::int as reviews
    from logs where film_id = ${filmId}`);
  const hist = await db.execute<{ rating: number; n: number }>(dsql`select rating, count(*)::int as n from logs where film_id = ${filmId} and rating is not null group by rating`);
  const dims = await db.execute<{ key: string; avg: number; n: number }>(dsql`
    select d.key, avg(d.value::int)::float as avg, count(*)::int as n
    from logs l, jsonb_each_text(l.dims) d where l.film_id = ${filmId} group by d.key`);
  const moods = await db.execute<{ mood: string; n: number }>(dsql`
    select mood_after as mood, count(*)::int as n from logs where film_id = ${filmId} and mood_after is not null group by mood_after order by n desc`);
  const [wl] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from watchlist where film_id = ${filmId}`);
  const histogram = Array.from({ length: 10 }, (_, i) => hist.find((h) => h.rating === i + 1)?.n ?? 0);
  return {
    watched: s.watched,
    average: s.avg,
    likes: s.likes,
    reviews: s.reviews,
    watchlisted: wl.n,
    histogram,
    dims: Object.fromEntries(dims.map((d) => [d.key, { avg: d.avg, n: d.n }])),
    moodsAfter: moods.map((m) => ({ mood: m.mood, n: m.n })),
  };
}

/** Evolução das notas em reassistidas: a história de cada filme visto mais de uma vez. */
export async function rewatchEvolution(userId: string) {
  const rows = await db.execute<{ film_id: number; title: string; year: number | null; poster_path: string | null; entries: { d: string; r: number | null }[] }>(dsql`
    select f.id as film_id, f.title, f.year, f.poster_path,
      json_agg(json_build_object('d', l.watched_on, 'r', l.rating) order by l.watched_on, l.id) as entries
    from logs l join films f on f.id = l.film_id
    where l.user_id = ${userId}
    group by f.id having count(*) > 1
    order by max(l.watched_on) desc limit 50`);
  return rows.map((r) => {
    const rated = r.entries.filter((e) => e.r != null);
    const delta = rated.length >= 2 ? rated[rated.length - 1].r! - rated[0].r! : 0;
    return {
      film: { id: r.film_id, title: r.title, year: r.year, posterPath: r.poster_path, posterUrl: posterUrl(r.poster_path) },
      entries: r.entries.map((e) => ({ date: e.d, rating: e.r })),
      delta,
    };
  });
}
