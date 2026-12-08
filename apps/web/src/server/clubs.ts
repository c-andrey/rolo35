// Cineclubes: grupos que decidem juntos o que assistir (votação por aprovação),
// com sugestões tiradas da interseção das watchlists dos membros.
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { badRequest, forbidden, notFound } from "./http";
import { ensureFilm, posterUrl } from "./tmdb";
import { toPublic } from "./users";

export const clubInput = z.object({ name: z.string().trim().min(2).max(80), description: z.string().max(1000).nullable().optional() });
export const sessionInput = z.object({
  title: z.string().trim().min(2).max(120),
  scheduledFor: z.string().datetime({ offset: true }).nullable().optional(),
  filmIds: z.array(z.number().int().positive()).max(12).optional(),
});

const code = () => randomBytes(6).toString("base64url").replace(/[-_]/g, "x").slice(0, 8).toUpperCase();

export async function createClub(userId: string, input: z.infer<typeof clubInput>) {
  return db.transaction(async (tx) => {
    const [c] = await tx.execute<{ id: number }>(dsql`
      insert into clubs (name, description, invite_code, owner_id) values (${input.name}, ${input.description ?? null}, ${code()}, ${userId}) returning id`);
    await tx.execute(dsql`insert into club_members (club_id, user_id, role) values (${c.id}, ${userId}, 'owner')`);
    return { id: Number(c.id) };
  });
}

async function membership(clubId: number, userId: string) {
  const [m] = await db.execute<{ role: string }>(dsql`select role from club_members where club_id = ${clubId} and user_id = ${userId}`);
  if (!m) throw forbidden("Você não participa deste cineclube");
  return m.role as "owner" | "member";
}

export async function joinClub(userId: string, inviteCode: string) {
  const [c] = await db.execute<{ id: number }>(dsql`select id from clubs where invite_code = ${inviteCode.trim().toUpperCase()}`);
  if (!c) throw notFound("Código de convite inválido");
  const [{ n }] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from club_members where club_id = ${c.id}`);
  if (n >= 50) throw badRequest("Este cineclube está cheio (50 membros)");
  await db.execute(dsql`insert into club_members (club_id, user_id) values (${c.id}, ${userId}) on conflict do nothing`);
  return { id: Number(c.id) };
}

export async function leaveClub(userId: string, clubId: number) {
  const role = await membership(clubId, userId);
  if (role === "owner") {
    // dono saindo: passa a coroa para o membro mais antigo ou apaga o clube vazio
    const [next] = await db.execute<{ user_id: string }>(dsql`select user_id from club_members where club_id = ${clubId} and user_id <> ${userId} order by joined_at limit 1`);
    if (!next) {
      await db.execute(dsql`delete from clubs where id = ${clubId}`);
      return;
    }
    await db.execute(dsql`update club_members set role = 'owner' where club_id = ${clubId} and user_id = ${next.user_id}`);
    await db.execute(dsql`update clubs set owner_id = ${next.user_id} where id = ${clubId}`);
  }
  await db.execute(dsql`delete from club_members where club_id = ${clubId} and user_id = ${userId}`);
}

export async function myClubs(userId: string) {
  const rows = await db.execute<{ id: number; name: string; description: string | null; members: number; next_title: string | null; next_at: Date | null }>(dsql`
    select c.id, c.name, c.description,
      (select count(*)::int from club_members x where x.club_id = c.id) as members,
      (select s.title from club_sessions s where s.club_id = c.id and s.status <> 'done' order by s.scheduled_for nulls last limit 1) as next_title,
      (select s.scheduled_for from club_sessions s where s.club_id = c.id and s.status <> 'done' order by s.scheduled_for nulls last limit 1) as next_at
    from clubs c join club_members m on m.club_id = c.id where m.user_id = ${userId} order by c.created_at desc`);
  return rows.map((r) => ({ id: Number(r.id), name: r.name, description: r.description, members: r.members, nextSession: r.next_title ? { title: r.next_title, at: r.next_at ? new Date(r.next_at).toISOString() : null } : null }));
}

export async function getClub(userId: string, clubId: number) {
  const role = await membership(clubId, userId);
  const [c] = await db.execute<{ id: number; name: string; description: string | null; invite_code: string; owner_id: string }>(dsql`select id, name, description, invite_code, owner_id from clubs where id = ${clubId}`);
  const members = await db.execute<{ id: string; handle: string; display_name: string; bio: string | null; avatar_color: string; role: string }>(dsql`
    select u.id, u.handle, u.display_name, u.bio, u.avatar_color, m.role from club_members m join users u on u.id = m.user_id where m.club_id = ${clubId} order by m.joined_at`);
  const sessions = await db.execute<{ id: number; title: string; scheduled_for: Date | null; status: string; winner_film_id: number | null; w_title: string | null; w_year: number | null; w_poster: string | null }>(dsql`
    select s.id, s.title, s.scheduled_for, s.status, s.winner_film_id, f.title as w_title, f.year as w_year, f.poster_path as w_poster
    from club_sessions s left join films f on f.id = s.winner_film_id where s.club_id = ${clubId} order by s.created_at desc limit 30`);
  const memberIds = members.map((m) => m.id);
  return {
    id: Number(c.id),
    name: c.name,
    description: c.description,
    inviteCode: c.invite_code,
    myRole: role,
    members: members.map((m) => ({ ...toPublic(m), role: m.role })),
    sessions: await Promise.all(sessions.map((s) => sessionDetail(Number(s.id), userId, s))),
    suggestions: await suggestions(memberIds),
  };
}

/** Filmes que mais membros têm na watchlist e que nenhum membro registrou ainda. */
async function suggestions(memberIds: string[]) {
  if (!memberIds.length) return [];
  const rows = await db.execute<{ film_id: number; title: string; year: number | null; poster_path: string | null; n: number; who: string[] }>(dsql`
    select f.id as film_id, f.title, f.year, f.poster_path, count(*)::int as n, array_agg(u.handle) as who
    from watchlist w join films f on f.id = w.film_id join users u on u.id = w.user_id
    where w.user_id in (${dsql.join(memberIds.map((id) => dsql`${id}`), dsql`, `)})
      and not exists (select 1 from logs l where l.film_id = w.film_id and l.user_id in (${dsql.join(memberIds.map((id) => dsql`${id}`), dsql`, `)}))
    group by f.id order by n desc, f.popularity desc nulls last limit 12`);
  return rows.map((r) => ({ film: { id: r.film_id, title: r.title, year: r.year, posterPath: r.poster_path, posterUrl: posterUrl(r.poster_path) }, wanted: r.n, who: r.who }));
}

async function sessionDetail(
  sessionId: number,
  userId: string,
  s: { title: string; scheduled_for: Date | null; status: string; winner_film_id: number | null; w_title: string | null; w_year: number | null; w_poster: string | null },
) {
  const opts = await db.execute<{ film_id: number; title: string; year: number | null; poster_path: string | null; votes: number; mine: boolean; voters: string[] }>(dsql`
    select f.id as film_id, f.title, f.year, f.poster_path,
      (select count(*)::int from session_votes v where v.session_id = o.session_id and v.film_id = o.film_id) as votes,
      exists(select 1 from session_votes v where v.session_id = o.session_id and v.film_id = o.film_id and v.user_id = ${userId}) as mine,
      array(select u.handle from session_votes v join users u on u.id = v.user_id where v.session_id = o.session_id and v.film_id = o.film_id) as voters
    from session_options o join films f on f.id = o.film_id where o.session_id = ${sessionId} order by votes desc, f.title`);
  return {
    id: sessionId,
    title: s.title,
    scheduledFor: s.scheduled_for ? new Date(s.scheduled_for).toISOString() : null,
    status: s.status,
    winner: s.winner_film_id ? { id: s.winner_film_id, title: s.w_title!, year: s.w_year, posterPath: s.w_poster, posterUrl: posterUrl(s.w_poster) } : null,
    options: opts.map((o) => ({ film: { id: o.film_id, title: o.title, year: o.year, posterPath: o.poster_path, posterUrl: posterUrl(o.poster_path) }, votes: o.votes, mine: o.mine, voters: o.voters })),
  };
}

async function sessionClub(sessionId: number) {
  const [s] = await db.execute<{ club_id: number; status: string }>(dsql`select club_id, status from club_sessions where id = ${sessionId}`);
  if (!s) throw notFound("Sessão não encontrada");
  return { clubId: Number(s.club_id), status: s.status };
}

export async function createSession(userId: string, clubId: number, input: z.infer<typeof sessionInput>) {
  await membership(clubId, userId);
  const [s] = await db.execute<{ id: number }>(dsql`
    insert into club_sessions (club_id, title, scheduled_for, created_by) values (${clubId}, ${input.title}, ${input.scheduledFor ?? null}, ${userId}) returning id`);
  for (const f of input.filmIds ?? []) await proposeFilm(userId, Number(s.id), f);
  return { id: Number(s.id) };
}

export async function proposeFilm(userId: string, sessionId: number, filmId: number) {
  const { clubId, status } = await sessionClub(sessionId);
  await membership(clubId, userId);
  if (status !== "voting") throw badRequest("A votação já foi encerrada");
  await ensureFilm(filmId);
  await db.execute(dsql`insert into session_options (session_id, film_id, proposed_by) values (${sessionId}, ${filmId}, ${userId}) on conflict do nothing`);
}

export async function vote(userId: string, sessionId: number, filmId: number, on: boolean) {
  const { clubId, status } = await sessionClub(sessionId);
  await membership(clubId, userId);
  if (status !== "voting") throw badRequest("A votação já foi encerrada");
  if (on) {
    const [o] = await db.execute(dsql`select 1 from session_options where session_id = ${sessionId} and film_id = ${filmId}`);
    if (!o) throw badRequest("Esse filme não está na votação");
    await db.execute(dsql`insert into session_votes (session_id, film_id, user_id) values (${sessionId}, ${filmId}, ${userId}) on conflict do nothing`);
  } else {
    await db.execute(dsql`delete from session_votes where session_id = ${sessionId} and film_id = ${filmId} and user_id = ${userId}`);
  }
}

/** Encerra a votação: vence o mais votado (empate → sorteio entre os empatados). */
export async function closeVoting(userId: string, sessionId: number) {
  const { clubId } = await sessionClub(sessionId);
  await membership(clubId, userId);
  const [w] = await db.execute<{ film_id: number }>(dsql`
    select o.film_id from session_options o
    left join session_votes v on v.session_id = o.session_id and v.film_id = o.film_id
    where o.session_id = ${sessionId} group by o.film_id order by count(v.user_id) desc, random() limit 1`);
  if (!w) throw badRequest("Nenhum filme proposto");
  await db.execute(dsql`update club_sessions set status = 'decided', winner_film_id = ${w.film_id} where id = ${sessionId}`);
  return { winnerFilmId: w.film_id };
}

export async function markSessionDone(userId: string, sessionId: number) {
  const { clubId } = await sessionClub(sessionId);
  await membership(clubId, userId);
  await db.execute(dsql`update club_sessions set status = 'done' where id = ${sessionId}`);
}
