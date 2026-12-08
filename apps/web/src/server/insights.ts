// DNA Cinéfilo, Passaporte, Desafios e Compatibilidade — análises do diário que o produto oferece
// e que não existem no "registrar e avaliar" tradicional.
import { CHALLENGES, GENRES, continentOf, DIMENSIONS, MOODS_AFTER, MOODS_BEFORE } from "@claquete/shared";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { posterUrl } from "./tmdb";

export async function dna(userId: string) {
  const [base] = await db.execute<{ n: number; avg: number | null; minutes: number }>(dsql`
    select count(*)::int as n, avg(rating)::float as avg, coalesce(sum(f.runtime),0)::int as minutes
    from logs l join films f on f.id = l.film_id where l.user_id = ${userId}`);

  // média do usuário por aspecto vs. média da comunidade (o quanto você é exigente em cada um)
  const dims = await db.execute<{ key: string; mine: number; n: number; all_avg: number | null }>(dsql`
    with mine as (
      select d.key, avg(d.value::int)::float as mine, count(*)::int as n
      from logs l, jsonb_each_text(l.dims) d where l.user_id = ${userId} group by d.key
    ), alls as (
      select d.key, avg(d.value::int)::float as all_avg from logs l, jsonb_each_text(l.dims) d group by d.key
    )
    select m.key, m.mine, m.n, a.all_avg from mine m left join alls a using (key)`);

  // gêneros: quantos vi e que nota dou (afinidade = volume × nota relativa)
  const genres = await db.execute<{ genre: number; n: number; avg: number | null }>(dsql`
    select g as genre, count(*)::int as n, avg(l.rating)::float as avg
    from logs l join films f on f.id = l.film_id, unnest(f.genres) g
    where l.user_id = ${userId} group by g order by n desc`);

  const decades = await db.execute<{ decade: number; n: number }>(dsql`
    select (f.year / 10 * 10)::int as decade, count(*)::int as n from logs l join films f on f.id = l.film_id
    where l.user_id = ${userId} and f.year is not null group by 1 order by 1`);

  const directors = await db.execute<{ id: number; name: string; n: number; avg: number | null }>(dsql`
    select (d->>'id')::int as id, d->>'name' as name, count(distinct l.film_id)::int as n, avg(l.rating)::float as avg
    from logs l join films f on f.id = l.film_id, jsonb_array_elements(f.directors) d
    where l.user_id = ${userId} group by 1, 2 order by n desc, avg desc nulls last limit 8`);

  const moodsBefore = await db.execute<{ mood: string; n: number; avg: number | null }>(dsql`
    select mood_before as mood, count(*)::int as n, avg(rating)::float as avg from logs
    where user_id = ${userId} and mood_before is not null group by 1 order by n desc`);
  const moodsAfter = await db.execute<{ mood: string; n: number }>(dsql`
    select mood_after as mood, count(*)::int as n from logs where user_id = ${userId} and mood_after is not null group by 1 order by n desc`);

  const weekdays = await db.execute<{ dow: number; n: number }>(dsql`
    select extract(isodow from watched_on)::int as dow, count(*)::int as n from logs where user_id = ${userId} group by 1`);

  // contra a maré: onde minha nota mais diverge da média da comunidade
  const contrarian = await db.execute<{ film_id: number; title: string; year: number | null; poster_path: string | null; mine: number; others: number }>(dsql`
    with mine as (select film_id, avg(rating)::float as mine from logs where user_id = ${userId} and rating is not null group by film_id),
    others as (select film_id, avg(rating)::float as others, count(distinct user_id) as n from logs where user_id <> ${userId} and rating is not null group by film_id)
    select f.id as film_id, f.title, f.year, f.poster_path, m.mine, o.others
    from mine m join others o using (film_id) join films f on f.id = m.film_id
    where o.n >= 2 order by abs(m.mine - o.others) desc limit 5`);

  const dimMap = new Map(dims.map((d) => [d.key, d]));
  const avg = base.avg ?? 0;
  const topGenres = genres.slice(0, 8).map((g) => ({
    id: g.genre,
    name: GENRES[g.genre] ?? String(g.genre),
    count: g.n,
    avg: g.avg,
    affinity: g.avg != null && avg ? Math.round((g.avg - avg) * 10) / 10 : 0,
  }));

  return {
    films: base.n,
    hours: Math.round(base.minutes / 60),
    averageRating: base.avg,
    dimensions: DIMENSIONS.map((d) => {
      const r = dimMap.get(d.key);
      return { key: d.key, label: d.label, mine: r?.mine ?? null, community: r?.all_avg ?? null, count: r?.n ?? 0 };
    }),
    genres: topGenres,
    decades: decades.map((d) => ({ decade: d.decade, count: d.n })),
    directors: directors.map((d) => ({ id: d.id, name: d.name, count: d.n, avg: d.avg })),
    moodsBefore: moodsBefore.map((m) => ({ ...m, ...meta(MOODS_BEFORE, m.mood) })),
    moodsAfter: moodsAfter.map((m) => ({ ...m, ...meta(MOODS_AFTER, m.mood) })),
    weekdays: Array.from({ length: 7 }, (_, i) => weekdays.find((w) => w.dow === i + 1)?.n ?? 0),
    contrarian: contrarian.map((c) => ({
      film: { id: c.film_id, title: c.title, year: c.year, posterPath: c.poster_path, posterUrl: posterUrl(c.poster_path) },
      mine: c.mine,
      others: c.others,
    })),
    archetype: archetype(topGenres, dims, decades, base.n),
  };
}

function meta(list: readonly { key: string; label: string; emoji: string }[], key: string) {
  const m = list.find((x) => x.key === key);
  return { label: m?.label ?? key, emoji: m?.emoji ?? "" };
}

/** Um "arquétipo" curto e divertido para o topo do DNA (determinístico, sem IA). */
function archetype(
  genres: { id: number; count: number }[],
  dims: { key: string; mine: number; all_avg: number | null }[],
  decades: { decade: number; n: number }[],
  total: number,
) {
  if (total < 5) return { title: "Em formação", description: "Registre pelo menos 5 filmes para revelar seu DNA." };
  const old = decades.filter((d) => d.decade < 1970).reduce((s, d) => s + d.n, 0) / total;
  const top = genres[0]?.id;
  const strict = dims.filter((d) => d.all_avg != null && d.mine < d.all_avg - 0.4).map((d) => d.key);
  if (old > 0.35) return { title: "Arqueólogo da tela", description: "Você garimpa clássicos e confia no tempo como curador." };
  if (strict.includes("roteiro")) return { title: "Caçador de furos", description: "Roteiro é onde você é mais exigente que a média." };
  if (strict.includes("visual")) return { title: "Olho de diretor de fotografia", description: "Você cobra mais da imagem do que quase todo mundo." };
  const byGenre: Record<number, [string, string]> = {
    27: ["Coração de pedra", "Terror é sua zona de conforto."],
    18: ["Colecionador de lágrimas", "Drama é o que mais te move."],
    35: ["Riso fácil", "Comédia é sua casa."],
    878: ["Viajante do amanhã", "Ficção científica domina sua estante."],
    16: ["Alma animada", "Animação não é só para criança — e você sabe disso."],
    28: ["Adrenalina pura", "Ação é o seu ritmo."],
    99: ["Investigador do real", "Documentários te prendem mais que ficção."],
    10749: ["Romântico incurável", "Romance é seu gênero de cabeceira."],
    53: ["Nervos de aço", "Suspense é seu combustível."],
    80: ["Detetive de sofá", "Crime e investigação são sua praia."],
  };
  const [title, description] = byGenre[top] ?? ["Explorador eclético", "Seu gosto atravessa gêneros sem pedir licença."];
  return { title, description };
}

export async function passport(userId: string) {
  const rows = await db.execute<{ country: string; n: number; first_film: number; title: string }>(dsql`
    select c as country, count(distinct l.film_id)::int as n, min(l.film_id) as first_film, min(f.title) as title
    from logs l join films f on f.id = l.film_id, unnest(f.countries) c
    where l.user_id = ${userId} group by c order by n desc`);
  const continents: Record<string, number> = {};
  for (const r of rows) {
    const c = continentOf(r.country);
    continents[c] = (continents[c] ?? 0) + r.n;
  }
  return {
    countries: rows.map((r) => ({ iso: r.country, count: r.n, continent: continentOf(r.country), example: r.title })),
    continents,
  };
}

export async function challenges(userId: string) {
  const [s] = await db.execute<{
    countries: number;
    decades: number;
    br: number;
    pre60: number;
    long: number;
    genres: number;
    top_director: number;
    cinema: number;
    duels: number;
    moments: number;
    total: number;
  }>(dsql`
    with v as (select distinct l.film_id, f.* from logs l join films f on f.id = l.film_id where l.user_id = ${userId})
    select
      (select count(distinct c)::int from v, unnest(v.countries) c) as countries,
      (select count(distinct (year / 10))::int from v where year is not null) as decades,
      (select count(*)::int from v where 'BR' = any(countries)) as br,
      (select count(*)::int from v where year < 1960) as pre60,
      (select count(*)::int from v where runtime > 180) as long,
      (select count(distinct g)::int from v, unnest(v.genres) g) as genres,
      (select coalesce(max(n), 0)::int from (select count(*) as n from v, jsonb_array_elements(v.directors) d group by d->>'id') x) as top_director,
      (select count(*)::int from logs where user_id = ${userId} and venue = 'cinema') as cinema,
      (select count(*)::int from duels where user_id = ${userId}) as duels,
      (select count(*)::int from moments where user_id = ${userId}) as moments,
      (select count(*)::int from logs where user_id = ${userId}) as total`);
  const conts = new Set((await passport(userId)).countries.map((c) => c.continent).filter((c) => c !== "Outros"));
  const progress: Record<string, number> = {
    volta_ao_mundo: s.countries,
    seis_continentes: conts.size,
    decadas: s.decades,
    cinema_nacional: s.br,
    pre_1960: s.pre60,
    maratonista: s.long,
    eclético: s.genres,
    autor: s.top_director,
    sala_escura: s.cinema,
    duelista: s.duels,
    cronista: s.moments,
    cem: s.total,
  };
  return CHALLENGES.map((c) => {
    const value = Math.min(progress[c.key] ?? 0, c.goal);
    return { ...c, value, done: value >= c.goal };
  });
}

/**
 * Compatibilidade de gosto entre duas pessoas:
 *  - concordância de notas nos filmes em comum (peso maior quanto mais filmes em comum)
 *  - semelhança do perfil de gêneros (cosseno)
 */
export async function compatibility(a: string, b: string) {
  const common = await db.execute<{ film_id: number; title: string; year: number | null; poster_path: string | null; ra: number; rb: number }>(dsql`
    with ra as (select film_id, avg(rating)::float as r from logs where user_id = ${a} and rating is not null group by film_id),
         rb as (select film_id, avg(rating)::float as r from logs where user_id = ${b} and rating is not null group by film_id)
    select f.id as film_id, f.title, f.year, f.poster_path, ra.r as ra, rb.r as rb
    from ra join rb using (film_id) join films f on f.id = ra.film_id`);
  const gen = await db.execute<{ user_id: string; g: number; n: number }>(dsql`
    select l.user_id, g, count(*)::int as n from logs l join films f on f.id = l.film_id, unnest(f.genres) g
    where l.user_id in (${a}, ${b}) group by 1, 2`);
  const va = new Map<number, number>();
  const vb = new Map<number, number>();
  for (const r of gen) (r.user_id === a ? va : vb).set(r.g, r.n);
  const keys = new Set([...va.keys(), ...vb.keys()]);
  let dot = 0, na = 0, nb = 0;
  for (const k of keys) {
    const x = va.get(k) ?? 0, y = vb.get(k) ?? 0;
    dot += x * y; na += x * x; nb += y * y;
  }
  const genreSim = na && nb ? dot / Math.sqrt(na * nb) : 0;
  const agreement = common.length ? 1 - common.reduce((s, c) => s + Math.abs(c.ra - c.rb), 0) / common.length / 9 : 0;
  const w = Math.min(common.length / 15, 1) * 0.7; // até 70% do peso vai para as notas quando há filmes em comum suficientes
  const score = Math.round(((agreement * w + genreSim * (1 - w)) || 0) * 100);
  const toFilm = (c: (typeof common)[number]) => ({ id: c.film_id, title: c.title, year: c.year, posterPath: c.poster_path, posterUrl: posterUrl(c.poster_path) });
  const sorted = [...common].sort((x, y) => Math.abs(x.ra - x.rb) - Math.abs(y.ra - y.rb));
  return {
    score,
    commonCount: common.length,
    agree: sorted.filter((c) => Math.abs(c.ra - c.rb) <= 1).slice(0, 6).map((c) => ({ film: toFilm(c), a: c.ra, b: c.rb })),
    disagree: sorted.reverse().filter((c) => Math.abs(c.ra - c.rb) >= 3).slice(0, 6).map((c) => ({ film: toFilm(c), a: c.ra, b: c.rb })),
    sharedGenres: [...keys]
      .map((k) => ({ id: k, name: GENRES[k] ?? String(k), score: Math.min(va.get(k) ?? 0, vb.get(k) ?? 0) }))
      .filter((g) => g.score > 0)
      .sort((x, y) => y.score - x.score)
      .slice(0, 5),
  };
}

/** Pessoas com gosto parecido (entre quem tem filmes em comum comigo). */
export async function tasteTwins(userId: string) {
  const cands = await db.execute<{ id: string; n: number }>(dsql`
    select l2.user_id as id, count(distinct l2.film_id)::int as n from logs l1 join logs l2 on l1.film_id = l2.film_id and l2.user_id <> l1.user_id
    join users u on u.id = l2.user_id and u.banned_at is null
    where l1.user_id = ${userId} group by l2.user_id order by n desc limit 15`);
  const out = [];
  for (const c of cands) {
    const comp = await compatibility(userId, c.id);
    const [u] = await db.execute<{ id: string; handle: string; display_name: string; bio: string | null; avatar_color: string }>(dsql`select id, handle, display_name, bio, avatar_color from users where id = ${c.id}`);
    out.push({ user: { id: u.id, handle: u.handle, displayName: u.display_name, bio: u.bio, avatarColor: u.avatar_color }, score: comp.score, common: comp.commonCount });
  }
  return out.sort((x, y) => y.score - x.score).slice(0, 8);
}

/** Retrospectiva do ano (grátis para todo mundo). */
export async function yearInReview(userId: string, year: number) {
  const [s] = await db.execute<{ n: number; minutes: number; new_films: number; rewatches: number; reviews: number; cinema: number }>(dsql`
    select count(*)::int as n, coalesce(sum(f.runtime),0)::int as minutes,
      count(*) filter (where not l.rewatch)::int as new_films, count(*) filter (where l.rewatch)::int as rewatches,
      count(*) filter (where l.review is not null)::int as reviews, count(*) filter (where l.venue = 'cinema')::int as cinema
    from logs l join films f on f.id = l.film_id
    where l.user_id = ${userId} and extract(year from l.watched_on) = ${year}`);
  const months = await db.execute<{ m: number; n: number }>(dsql`
    select extract(month from watched_on)::int as m, count(*)::int as n from logs where user_id = ${userId} and extract(year from watched_on) = ${year} group by 1`);
  const top = await db.execute<{ id: number; title: string; year: number | null; poster_path: string | null; rating: number }>(dsql`
    select f.id, f.title, f.year, f.poster_path, max(l.rating)::int as rating from logs l join films f on f.id = l.film_id
    where l.user_id = ${userId} and extract(year from l.watched_on) = ${year} and l.rating is not null
    group by f.id order by rating desc, max(l.watched_on) desc limit 10`);
  return {
    year,
    ...s,
    hours: Math.round(s.minutes / 60),
    months: Array.from({ length: 12 }, (_, i) => months.find((m) => m.m === i + 1)?.n ?? 0),
    top: top.map((t) => ({ film: { id: t.id, title: t.title, year: t.year, posterPath: t.poster_path, posterUrl: posterUrl(t.poster_path) }, rating: t.rating })),
  };
}
