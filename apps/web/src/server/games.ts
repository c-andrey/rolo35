// Minijogos: Fotograma (adivinhe o filme por fotos de cena), Filmografia (liste os filmes de um diretor em
// 2 minutos) e Elenco (atores revelados do 6º ao protagonista).
// Cada jogo tem um desafio do dia (igual para todos, vale XP uma vez) e treino livre (não vale XP).
// O alvo fica só no servidor (game_plays.target) até a partida acabar: o cliente recebe só o que já foi revelado.
import { sql as dsql } from "drizzle-orm";
import { z } from "zod";
import type { FilmSummary } from "@claquete/shared";
import { db, schema } from "./db";
import { badRequest, notFound } from "./http";
import { demoMode, directedFilms, ensureFilm, gamePool, imageUrl, movieCredits, movieStills } from "./tmdb";

export const GAMES = ["fotograma", "filmografia", "elenco"] as const;
export type GameKey = (typeof GAMES)[number];

export const GAME_INFO: Record<GameKey, { title: string; tagline: string; rules: string }> = {
  fotograma: {
    title: "Fotograma",
    tagline: "Adivinhe o filme por fotos de cena.",
    rules: "Seis fotos, seis chances. Cada erro (ou pulo) revela uma foto nova, da mais difícil para a mais famosa.",
  },
  filmografia: {
    title: "Filmografia",
    tagline: "Quantos filmes desse diretor você lembra?",
    rules: "Dois minutos para escrever os filmes dirigidos por ele. No fim, a filmografia completa com ano e nota.",
  },
  elenco: {
    title: "Elenco",
    tagline: "Adivinhe o filme pelos atores.",
    rules: "Começa pelo 6º nome do elenco. Cada erro revela o próximo, até o protagonista. Depois do 4º erro, aparece o ano.",
  },
};

const MAX_TRIES = 6;
const FILMOGRAFIA_SECONDS = 120;
const FILMOGRAFIA_WIN = 3; // acertos para a partida contar como vitória (XP)
const LAUNCH_DAY = "2026-12-08"; // desafio nº 1

type Stills = { filmId: number; title: string; year: number | null; posterPath: string | null; stills: string[] };
type Cast = { filmId: number; title: string; year: number | null; posterPath: string | null; cast: { name: string; character: string; profilePath: string | null }[] };
type Filmo = Awaited<ReturnType<typeof directedFilms>>;
type Guess = { filmId?: number; title?: string; year?: number | null; correct: boolean; skipped?: boolean };

// ───────── Sorteio ─────────

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Ordem de tentativa determinística (dia) ou aleatória (treino) sobre a lista de filmes conhecidos. */
function order<T>(list: T[], seed: string | null) {
  const out = [...list];
  let h = seed ? hash(seed) : Math.floor(Math.random() * 2 ** 31);
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function buildTarget(game: GameKey, seed: string | null, avoid: Set<number>): Promise<Record<string, unknown>> {
  if (demoMode()) throw badRequest("Os jogos precisam do catálogo do TMDB (o servidor está em modo demonstração).");
  const pool = order(await gamePool(), seed).filter((f) => !avoid.has(f.id));
  for (const f of pool.slice(0, 25)) {
    if (game === "fotograma") {
      const stills = (await movieStills(f.id)).slice(0, 12);
      if (stills.length < MAX_TRIES) continue;
      // as 6 menos votadas entre as 12 mais votadas primeiro; a mais famosa por último
      const pick = [...stills.slice(MAX_TRIES - 1, 2 * MAX_TRIES - 1).reverse().slice(0, MAX_TRIES - 1), stills[0]];
      return { filmId: f.id, title: f.title, year: f.year, posterPath: f.posterPath, stills: pick } satisfies Stills;
    }
    if (game === "elenco") {
      const { cast } = await movieCredits(f.id);
      if (cast.length < MAX_TRIES) continue;
      return {
        filmId: f.id,
        title: f.title,
        year: f.year,
        posterPath: f.posterPath,
        cast: cast.slice(0, MAX_TRIES).map((c) => ({ name: c.name, character: c.character, profilePath: c.profile_path })),
      } satisfies Cast;
    }
    const { directors } = await movieCredits(f.id);
    for (const d of directors) {
      if (avoid.has(-d.id)) continue;
      const filmo = await directedFilms(d.id);
      if (filmo.films.length >= 6) return filmo satisfies Filmo;
    }
  }
  throw new Error("Não achei um desafio com dados suficientes");
}

/** Id usado para não repetir alvo: filme (positivo) ou diretor (negativo). */
const targetKey = (game: GameKey, t: Record<string, unknown>) => (game === "filmografia" ? -Number(t.id) : Number(t.filmId));

async function today() {
  const [r] = await db.execute<{ day: string; n: number }>(
    dsql`select to_char(now(), 'YYYY-MM-DD') as day, (current_date - ${LAUNCH_DAY}::date + 1)::int as n`,
  );
  return { day: r.day, number: r.n };
}

async function dailyTarget(game: GameKey, day: string) {
  const [hit] = await db.execute<{ target: Record<string, unknown> }>(dsql`select target from game_daily where game = ${game} and day = ${day}`);
  if (hit) return hit.target;
  const recent = await db.execute<{ target: Record<string, unknown> }>(
    dsql`select target from game_daily where game = ${game} and day > ${day}::date - 365`,
  );
  const target = await buildTarget(game, `${game}:${day}`, new Set(recent.map((r) => targetKey(game, r.target))));
  await db.insert(schema.gameDaily).values({ game, day, target }).onConflictDoNothing();
  const [row] = await db.execute<{ target: Record<string, unknown> }>(dsql`select target from game_daily where game = ${game} and day = ${day}`);
  return row.target;
}

// ───────── Partidas ─────────

type PlayRow = {
  id: number;
  user_id: string;
  game: GameKey;
  day: string | null;
  target: Record<string, unknown>;
  state: Record<string, unknown>;
  status: "playing" | "won" | "lost";
  score: number;
  started_at: Date;
};

async function loadPlay(userId: string, id: number) {
  const [p] = await db.execute<PlayRow>(dsql`
    select id, user_id, game, to_char(day, 'YYYY-MM-DD') as day, target, state, status, score, started_at
    from game_plays where id = ${id} and user_id = ${userId}`);
  if (!p) throw notFound("Partida não encontrada");
  return { ...p, id: Number(p.id), started_at: new Date(p.started_at) };
}

export const startInput = z.object({ mode: z.enum(["daily", "practice"]).default("daily") });

export async function startGame(userId: string, game: GameKey, mode: "daily" | "practice") {
  if (mode === "daily") {
    const { day } = await today();
    const [existing] = await db.execute<{ id: number }>(dsql`select id from game_plays where user_id = ${userId} and game = ${game} and day = ${day}`);
    if (existing) return viewPlay(userId, Number(existing.id));
    const target = await dailyTarget(game, day);
    const [row] = await db.execute<{ id: number }>(dsql`
      insert into game_plays (user_id, game, day, target, state) values (${userId}, ${game}, ${day}, ${JSON.stringify(target)}::jsonb, '{}'::jsonb)
      on conflict (user_id, game, day) where day is not null do update set game = excluded.game
      returning id`);
    return viewPlay(userId, Number(row.id));
  }
  const recent = await db.execute<{ target: Record<string, unknown> }>(
    dsql`select target from game_plays where user_id = ${userId} and game = ${game} order by started_at desc limit 30`,
  );
  const target = await buildTarget(game, null, new Set(recent.map((r) => targetKey(game, r.target))));
  const [row] = await db.execute<{ id: number }>(dsql`
    insert into game_plays (user_id, game, target, state) values (${userId}, ${game}, ${JSON.stringify(target)}::jsonb, '{}'::jsonb) returning id`);
  return viewPlay(userId, Number(row.id));
}

export const guessInput = z.object({
  filmId: z.number().int().positive().optional(),
  text: z.string().trim().min(1).max(200).optional(),
  skip: z.boolean().optional(),
});

/** Normaliza título para comparar: sem acento, sem pontuação, sem artigo inicial. */
export function normTitle(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/^(o|a|os|as|um|uma|the|el|la|le|les|l|il|lo|der|die|das)\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function lev(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** O texto digitado bate com o filme? Aceita título em português, original, antes do subtítulo e erro de digitação leve. */
export function titleMatches(text: string, film: { title: string; originalTitle: string }) {
  const g = normTitle(text);
  if (g.length < 2) return false;
  const variants = new Set<string>();
  for (const t of [film.title, film.originalTitle]) {
    variants.add(normTitle(t));
    const head = t.split(/[:–—]| - /)[0];
    if (head.trim().length >= 4) variants.add(normTitle(head));
  }
  for (const v of variants) {
    if (!v) continue;
    if (v === g) return true;
    if (g.length >= 5 && lev(g, v) <= Math.max(1, Math.floor(v.length / 7))) return true;
  }
  return false;
}

export async function guessGame(userId: string, id: number, input: z.infer<typeof guessInput>) {
  const p = await loadPlay(userId, id);
  if (p.status !== "playing") return { matched: null, view: await viewPlay(userId, id) };
  let matched: { title: string; year: number; vote: number } | null = null;

  if (p.game === "filmografia") {
    const t = p.target as unknown as Filmo;
    const found = (p.state.found as number[] | undefined) ?? [];
    const misses = (p.state.misses as string[] | undefined) ?? [];
    if (timeLeft(p) <= 0) {
      await finish(p.id, found.length >= FILMOGRAFIA_WIN ? "won" : "lost", found.length);
      return { matched: null, view: await viewPlay(userId, id) };
    }
    if (!input.text) throw badRequest("Escreva o nome de um filme");
    const hit = t.films.find((f) => titleMatches(input.text!, f));
    if (hit && !found.includes(hit.id)) {
      found.push(hit.id);
      matched = { title: hit.title, year: hit.year, vote: hit.vote };
    } else if (!hit) misses.push(input.text.slice(0, 80));
    const done = found.length === t.films.length;
    await db.execute(dsql`
      update game_plays set state = ${JSON.stringify({ found, misses })}::jsonb, score = ${found.length}
      ${done ? dsql`, status = 'won', finished_at = now()` : dsql``}
      where id = ${p.id}`);
    return { matched, view: await viewPlay(userId, id) };
  }

  const t = p.target as unknown as Stills | Cast;
  const guesses = (p.state.guesses as Guess[] | undefined) ?? [];
  let g: Guess;
  if (input.skip) g = { correct: false, skipped: true };
  else {
    if (!input.filmId) throw badRequest("Escolha um filme");
    const f = await ensureFilm(input.filmId).catch(() => null);
    g = { filmId: input.filmId, title: f?.title, year: f?.year ?? null, correct: input.filmId === t.filmId };
  }
  guesses.push(g);
  const status = g.correct ? "won" : guesses.length >= MAX_TRIES ? "lost" : "playing";
  await db.execute(dsql`
    update game_plays set state = ${JSON.stringify({ guesses })}::jsonb, score = ${g.correct ? guesses.length : 0}, status = ${status}
    ${status !== "playing" ? dsql`, finished_at = now()` : dsql``}
    where id = ${p.id}`);
  return { matched: null, view: await viewPlay(userId, id) };
}

/** Desistir (ou acabou o tempo da Filmografia). */
export async function finishGame(userId: string, id: number) {
  const p = await loadPlay(userId, id);
  if (p.status === "playing") {
    const found = ((p.state.found as number[] | undefined) ?? []).length;
    await finish(p.id, p.game === "filmografia" && found >= FILMOGRAFIA_WIN ? "won" : "lost", p.game === "filmografia" ? found : 0);
  }
  return viewPlay(userId, id);
}

async function finish(id: number, status: "won" | "lost", score: number) {
  await db.execute(dsql`update game_plays set status = ${status}, score = ${score}, finished_at = now() where id = ${id} and status = 'playing'`);
}

function timeLeft(p: Pick<PlayRow, "started_at">) {
  return Math.ceil((p.started_at.getTime() + (FILMOGRAFIA_SECONDS + 3) * 1000 - Date.now()) / 1000);
}

// ───────── O que o cliente vê ─────────

const film = (t: { filmId: number; title: string; year: number | null; posterPath: string | null }): FilmSummary => ({
  id: t.filmId,
  title: t.title,
  year: t.year,
  posterPath: t.posterPath,
  posterUrl: imageUrl(t.posterPath),
});

export async function viewPlay(userId: string, id: number) {
  let p = await loadPlay(userId, id);
  if (p.game === "filmografia" && p.status === "playing" && timeLeft(p) <= 0) {
    const found = ((p.state.found as number[] | undefined) ?? []).length;
    await finish(p.id, found >= FILMOGRAFIA_WIN ? "won" : "lost", found);
    p = await loadPlay(userId, id);
  }
  const over = p.status !== "playing";
  const { day: todayStr, number: todayN } = await today();
  const number = p.day ? todayN - Math.round((Date.parse(todayStr) - Date.parse(p.day)) / 864e5) : null;
  const base = { id: p.id, game: p.game, mode: p.day ? ("daily" as const) : ("practice" as const), number, status: p.status, score: p.score, maxTries: MAX_TRIES };

  if (p.game === "filmografia") {
    const t = p.target as unknown as Filmo;
    const found = new Set((p.state.found as number[] | undefined) ?? []);
    return {
      ...base,
      director: { name: t.name, photoUrl: imageUrl(t.profilePath, "w185") },
      total: t.films.length,
      seconds: FILMOGRAFIA_SECONDS,
      timeLeft: over ? 0 : Math.max(0, timeLeft(p) - 3),
      winAt: FILMOGRAFIA_WIN,
      misses: ((p.state.misses as string[] | undefined) ?? []).length,
      found: t.films.filter((f) => found.has(f.id)).map((f) => ({ id: f.id, title: f.title, year: f.year, vote: f.vote })),
      answer: over
        ? t.films.map((f) => ({ id: f.id, title: f.title, year: f.year, vote: f.vote, posterUrl: imageUrl(f.posterPath, "w185"), found: found.has(f.id) }))
        : null,
    };
  }

  const guesses = (p.state.guesses as Guess[] | undefined) ?? [];
  const shown = over ? MAX_TRIES : Math.min(MAX_TRIES, guesses.length + 1);
  if (p.game === "fotograma") {
    const t = p.target as unknown as Stills;
    return { ...base, guesses, stills: t.stills.slice(0, shown).map((s) => imageUrl(s, "w780")!), answer: over ? film(t) : null };
  }
  const t = p.target as unknown as Cast;
  // do 6º para o 1º: revelados = os `shown` últimos, mostrados com a posição no elenco
  const cast = t.cast
    .map((c, i) => ({ position: i + 1, name: c.name, character: c.character, photoUrl: imageUrl(c.profilePath, "w185") }))
    .slice(MAX_TRIES - shown)
    .reverse();
  return { ...base, guesses, cast, year: over || guesses.length >= 4 ? t.year : null, answer: over ? film(t) : null };
}

export type GameView = Awaited<ReturnType<typeof viewPlay>>;

/** Hub: os 3 jogos com o resultado de hoje de quem está vendo. */
export async function gamesHub(userId: string | null) {
  const { day, number } = await today();
  const mine = userId
    ? await db.execute<{ id: number; game: GameKey; status: string; score: number }>(
        dsql`select id, game, status, score from game_plays where user_id = ${userId} and day = ${day}`,
      )
    : [];
  const stats = await db.execute<{ game: GameKey; players: number; winners: number }>(dsql`
    select game, count(*)::int as players, count(*) filter (where status = 'won')::int as winners
    from game_plays where day = ${day} and status <> 'playing' group by game`);
  return {
    day,
    number,
    available: !demoMode(),
    games: GAMES.map((g) => {
      const m = mine.find((r) => r.game === g);
      const s = stats.find((r) => r.game === g);
      return {
        key: g,
        ...GAME_INFO[g],
        today: m ? { playId: Number(m.id), status: m.status, score: m.score } : null,
        players: s?.players ?? 0,
        winners: s?.winners ?? 0,
      };
    }),
  };
}

export const gameKey = z.enum(GAMES);
