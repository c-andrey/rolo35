// Duelos: o ranking pessoal nasce de comparações "A ou B?" em vez de só estrelas.
// Elo clássico (K decrescente com o nº de partidas) por usuário/filme.
import { ELO_START } from "@claquete/shared";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { badRequest } from "./http";
import { posterUrl } from "./tmdb";

/** Nota inicial puxa o Elo de partida: 5★ começa mais alto que 1★, o que acelera a convergência. */
export function seedElo(rating: number | null) {
  return rating ? ELO_START + (rating - 5.5) * 40 : ELO_START;
}

export function expected(a: number, b: number) {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

export function kFactor(matches: number) {
  return matches < 5 ? 48 : matches < 15 ? 32 : 20;
}

export function applyElo(winner: { elo: number; matches: number }, loser: { elo: number; matches: number }) {
  const ew = expected(winner.elo, loser.elo);
  return {
    winner: winner.elo + kFactor(winner.matches) * (1 - ew),
    loser: loser.elo - kFactor(loser.matches) * (1 - ew),
  };
}

export async function ensureElo(userId: string, filmId: number, rating: number | null) {
  await db.execute(dsql`insert into film_elo (user_id, film_id, elo) values (${userId}, ${filmId}, ${seedElo(rating)}) on conflict do nothing`);
}

type Cand = { film_id: number; elo: number; matches: number; title: string; year: number | null; poster_path: string | null };

/**
 * Próximo par: escolhe o filme com menos duelos e um adversário de Elo próximo
 * (o par mais informativo), evitando repetir pares recentes.
 */
export async function nextPair(userId: string) {
  // garante que todo filme assistido está no pool (registros antigos/importados)
  await db.execute(dsql`
    insert into film_elo (user_id, film_id, elo)
    select ${userId}, film_id, ${ELO_START} + (coalesce(avg(rating), 5.5) - 5.5) * 40 from logs where user_id = ${userId} group by film_id
    on conflict do nothing`);
  const pool = await db.execute<Cand>(dsql`
    select e.film_id, e.elo, e.matches, f.title, f.year, f.poster_path
    from film_elo e join films f on f.id = e.film_id where e.user_id = ${userId}`);
  if (pool.length < 2) return null;
  const recent = await db.execute<{ a: number; b: number }>(dsql`
    select least(winner_id, loser_id) as a, greatest(winner_id, loser_id) as b from duels where user_id = ${userId} order by id desc limit 60`);
  const seen = new Set(recent.map((r) => `${r.a}:${r.b}`));
  const minMatches = Math.min(...pool.map((p) => p.matches));
  const fresh = pool.filter((p) => p.matches <= minMatches + 1);
  const a = fresh[Math.floor(Math.random() * fresh.length)];
  const rivals = pool
    .filter((p) => p.film_id !== a.film_id && !seen.has(`${Math.min(a.film_id, p.film_id)}:${Math.max(a.film_id, p.film_id)}`))
    .sort((x, y) => Math.abs(x.elo - a.elo) - Math.abs(y.elo - a.elo));
  const b = rivals.length ? rivals[Math.floor(Math.random() * Math.min(4, rivals.length))] : pool.find((p) => p.film_id !== a.film_id)!;
  const toFilm = (c: Cand) => ({ id: c.film_id, title: c.title, year: c.year, posterPath: c.poster_path, posterUrl: posterUrl(c.poster_path) });
  const [{ n }] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from duels where user_id = ${userId}`);
  return { a: toFilm(a), b: toFilm(b), totalDuels: n, poolSize: pool.length };
}

export async function recordDuel(userId: string, winnerId: number, loserId: number) {
  if (winnerId === loserId) throw badRequest("Escolha dois filmes diferentes");
  const rows = await db.execute<{ film_id: number; elo: number; matches: number }>(dsql`
    select film_id, elo, matches from film_elo where user_id = ${userId} and film_id in (${winnerId}, ${loserId})`);
  const w = rows.find((r) => r.film_id === winnerId);
  const l = rows.find((r) => r.film_id === loserId);
  if (!w || !l) throw badRequest("Só dá para duelar filmes que você já assistiu");
  const next = applyElo(w, l);
  await db.transaction(async (tx) => {
    await tx.execute(dsql`insert into duels (user_id, winner_id, loser_id) values (${userId}, ${winnerId}, ${loserId})`);
    await tx.execute(dsql`update film_elo set elo = ${next.winner}, matches = matches + 1 where user_id = ${userId} and film_id = ${winnerId}`);
    await tx.execute(dsql`update film_elo set elo = ${next.loser}, matches = matches + 1 where user_id = ${userId} and film_id = ${loserId}`);
  });
  return { winnerElo: Math.round(next.winner), loserElo: Math.round(next.loser) };
}

/** Ranking pessoal (só filmes com ao menos 1 duelo entram com posição "confirmada"). */
export async function ranking(userId: string, limit = 100) {
  const rows = await db.execute<Cand>(dsql`
    select e.film_id, e.elo, e.matches, f.title, f.year, f.poster_path
    from film_elo e join films f on f.id = e.film_id
    where e.user_id = ${userId} order by e.elo desc limit ${limit}`);
  return rows.map((r, i) => ({
    position: i + 1,
    elo: Math.round(r.elo),
    matches: r.matches,
    provisional: r.matches < 3,
    film: { id: r.film_id, title: r.title, year: r.year, posterPath: r.poster_path, posterUrl: posterUrl(r.poster_path) },
  }));
}
