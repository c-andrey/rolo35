// Watchlist, listas e Momentos.
import { z } from "zod";
import { MOMENT_KINDS } from "@claquete/shared";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { badRequest, forbidden, notFound } from "./http";
import { ensureFilm, posterUrl, providerIdsFor } from "./tmdb";
import { toPublic } from "./users";

type FilmCols = { film_id: number; title: string; year: number | null; poster_path: string | null };
const film = (r: FilmCols) => ({ id: r.film_id, title: r.title, year: r.year, posterPath: r.poster_path, posterUrl: posterUrl(r.poster_path) });

// ───────── Watchlist ─────────

export async function setWatchlist(userId: string, filmId: number, on: boolean) {
  if (on) {
    await ensureFilm(filmId);
    await db.execute(dsql`insert into watchlist (user_id, film_id) values (${userId}, ${filmId}) on conflict do nothing`);
  } else {
    await db.execute(dsql`delete from watchlist where user_id = ${userId} and film_id = ${filmId}`);
  }
  return { inWatchlist: on };
}

export async function getWatchlist(userId: string, opts: { onlyMyProviders?: number[] } = {}) {
  const rows = await db.execute<FilmCols & { runtime: number | null; genres: number[]; created_at: Date }>(dsql`
    select f.id as film_id, f.title, f.year, f.poster_path, f.runtime, f.genres, w.created_at
    from watchlist w join films f on f.id = w.film_id where w.user_id = ${userId} order by w.created_at desc limit 500`);
  let items = rows.map((r) => ({ film: film(r), runtime: r.runtime, genres: r.genres, addedAt: new Date(r.created_at).toISOString(), providers: [] as number[] }));
  if (opts.onlyMyProviders?.length) {
    const prov = await providerIdsFor(items.map((i) => i.film.id));
    items = items
      .map((i) => ({ ...i, providers: prov.get(i.film.id) ?? [] }))
      .filter((i) => i.providers.some((p) => opts.onlyMyProviders!.includes(p)));
  }
  return items;
}

// ───────── Listas ─────────

export const listInput = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().max(4000).nullable().optional(),
  ranked: z.boolean().optional(),
  isPublic: z.boolean().optional(),
});

export async function createList(userId: string, input: z.infer<typeof listInput>) {
  const [r] = await db.execute<{ id: number }>(dsql`
    insert into lists (user_id, title, description, ranked, is_public)
    values (${userId}, ${input.title}, ${input.description ?? null}, ${input.ranked ?? false}, ${input.isPublic ?? true}) returning id`);
  return { id: Number(r.id) };
}

async function ownList(userId: string, listId: number) {
  const [l] = await db.execute<{ user_id: string }>(dsql`select user_id from lists where id = ${listId}`);
  if (!l) throw notFound("Lista não encontrada");
  if (l.user_id !== userId) throw forbidden();
}

export async function updateList(userId: string, listId: number, input: Partial<z.infer<typeof listInput>>) {
  await ownList(userId, listId);
  await db.execute(dsql`update lists set
    title = coalesce(${input.title ?? null}, title),
    description = case when ${input.description === undefined} then description else ${input.description ?? null} end,
    ranked = coalesce(${input.ranked ?? null}, ranked),
    is_public = coalesce(${input.isPublic ?? null}, is_public)
    where id = ${listId}`);
}

export async function deleteList(userId: string, listId: number) {
  await ownList(userId, listId);
  await db.execute(dsql`delete from lists where id = ${listId}`);
}

export async function addToList(userId: string, listId: number, filmId: number, note?: string | null) {
  await ownList(userId, listId);
  await ensureFilm(filmId);
  await db.execute(dsql`
    insert into list_items (list_id, film_id, position, note)
    values (${listId}, ${filmId}, (select coalesce(max(position), 0) + 1 from list_items where list_id = ${listId}), ${note ?? null})
    on conflict (list_id, film_id) do update set note = excluded.note`);
}

export async function removeFromList(userId: string, listId: number, filmId: number) {
  await ownList(userId, listId);
  await db.execute(dsql`delete from list_items where list_id = ${listId} and film_id = ${filmId}`);
}

export async function reorderList(userId: string, listId: number, filmIds: number[]) {
  await ownList(userId, listId);
  await db.transaction(async (tx) => {
    for (const [i, id] of filmIds.entries()) {
      await tx.execute(dsql`update list_items set position = ${i + 1} where list_id = ${listId} and film_id = ${id}`);
    }
  });
}

export async function getList(listId: number, viewerId: string | null) {
  const [l] = await db.execute<{ id: number; title: string; description: string | null; ranked: boolean; is_public: boolean; created_at: Date; user_id: string; handle: string; display_name: string; bio: string | null; avatar_color: string; hidden_at: Date | null }>(dsql`
    select l.id, l.title, l.description, l.ranked, l.is_public, l.created_at, l.hidden_at, u.id as user_id, u.handle, u.display_name, u.bio, u.avatar_color
    from lists l join users u on u.id = l.user_id where l.id = ${listId}`);
  if (!l || l.hidden_at || (!l.is_public && l.user_id !== viewerId)) throw notFound("Lista não encontrada");
  const items = await db.execute<FilmCols & { position: number; note: string | null; watched: boolean }>(dsql`
    select f.id as film_id, f.title, f.year, f.poster_path, i.position, i.note,
      exists(select 1 from logs x where x.user_id = ${viewerId} and x.film_id = f.id) as watched
    from list_items i join films f on f.id = i.film_id where i.list_id = ${listId} order by i.position`);
  return {
    id: Number(l.id),
    title: l.title,
    description: l.description,
    ranked: l.ranked,
    isPublic: l.is_public,
    createdAt: new Date(l.created_at).toISOString(),
    owner: toPublic({ id: l.user_id, handle: l.handle, display_name: l.display_name, bio: l.bio, avatar_color: l.avatar_color }),
    items: items.map((i) => ({ film: film(i), position: i.position, note: i.note, watched: i.watched })),
    progress: viewerId ? items.filter((i) => i.watched).length : null,
  };
}

export async function listsOf(userId: string, viewerId: string | null) {
  const rows = await db.execute<{ id: number; title: string; description: string | null; ranked: boolean; is_public: boolean; n: number; posters: (string | null)[] }>(dsql`
    select l.id, l.title, l.description, l.ranked, l.is_public,
      (select count(*)::int from list_items i where i.list_id = l.id) as n,
      array(select f.poster_path from list_items i join films f on f.id = i.film_id where i.list_id = l.id order by i.position limit 4) as posters
    from lists l where l.user_id = ${userId} and l.hidden_at is null and (l.is_public or l.user_id = ${viewerId})
    order by l.created_at desc`);
  return rows.map((r) => ({ id: Number(r.id), title: r.title, description: r.description, ranked: r.ranked, isPublic: r.is_public, count: r.n, posters: r.posters.map((p) => posterUrl(p)) }));
}

export async function recentLists(limit = 12) {
  const rows = await db.execute<{ id: number; title: string; n: number; posters: (string | null)[]; user_id: string; handle: string; display_name: string; bio: string | null; avatar_color: string }>(dsql`
    select l.id, l.title, u.id as user_id, u.handle, u.display_name, u.bio, u.avatar_color,
      (select count(*)::int from list_items i where i.list_id = l.id) as n,
      array(select f.poster_path from list_items i join films f on f.id = i.film_id where i.list_id = l.id order by i.position limit 4) as posters
    from lists l join users u on u.id = l.user_id
    where l.is_public and l.hidden_at is null and u.banned_at is null and exists(select 1 from list_items i where i.list_id = l.id)
    order by l.created_at desc limit ${limit}`);
  return rows.map((r) => ({ id: Number(r.id), title: r.title, count: r.n, posters: r.posters.map((p) => posterUrl(p)), owner: toPublic({ ...r, id: r.user_id }) }));
}

// ───────── Momentos ─────────

export const momentInput = z.object({
  filmId: z.number().int().positive(),
  minute: z.number().int().min(0).max(1000),
  kind: z.enum(MOMENT_KINDS.map((k) => k.key) as [string, ...string[]]),
  body: z.string().trim().min(1).max(500),
});

export async function addMoment(userId: string, input: z.infer<typeof momentInput>) {
  const f = await ensureFilm(input.filmId);
  if (f.runtime && input.minute > f.runtime + 5) throw badRequest(`O filme tem ${f.runtime} minutos`);
  const [r] = await db.execute<{ id: number }>(dsql`
    insert into moments (user_id, film_id, minute, kind, body) values (${userId}, ${input.filmId}, ${input.minute}, ${input.kind}, ${input.body}) returning id`);
  return { id: Number(r.id) };
}

export async function deleteMoment(userId: string, id: number, isAdmin = false) {
  const [m] = await db.execute<{ user_id: string }>(dsql`select user_id from moments where id = ${id}`);
  if (!m) throw notFound();
  if (m.user_id !== userId && !isAdmin) throw forbidden();
  await db.execute(dsql`delete from moments where id = ${id}`);
}

/**
 * Momentos de um filme até o minuto `upTo` (escudo de spoiler: quem está assistindo agora
 * só vê o que já passou). Também devolve a "curva de reações" por faixa de 5 minutos.
 */
export async function filmMoments(filmId: number, upTo: number | null) {
  const rows = await db.execute<{ id: number; minute: number; kind: string; body: string; created_at: Date; user_id: string; handle: string; display_name: string; bio: string | null; avatar_color: string }>(dsql`
    select m.id, m.minute, m.kind, m.body, m.created_at, u.id as user_id, u.handle, u.display_name, u.bio, u.avatar_color
    from moments m join users u on u.id = m.user_id
    where m.film_id = ${filmId} and m.hidden_at is null and u.banned_at is null and (${upTo}::int is null or m.minute <= ${upTo}::int)
    order by m.minute, m.created_at limit 500`);
  const density = await db.execute<{ bucket: number; n: number }>(dsql`
    select (minute / 5) * 5 as bucket, count(*)::int as n from moments where film_id = ${filmId} and hidden_at is null group by 1 order by 1`);
  return {
    moments: rows.map((r) => ({
      id: Number(r.id),
      filmId,
      minute: r.minute,
      kind: r.kind,
      body: r.body,
      createdAt: new Date(r.created_at).toISOString(),
      user: toPublic({ ...r, id: r.user_id }),
    })),
    density: density.map((d) => ({ minute: d.bucket, count: d.n })),
  };
}
