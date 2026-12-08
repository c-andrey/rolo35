// Dados de demonstração para desenvolvimento: `npm run db:seed` (NUNCA rodar em produção).
// Usuários: ana, bruno, carla, davi, elis, fabio — senha "claquete123". Admin: o primeiro usuário da base.
import { sql as dsql } from "drizzle-orm";
import { db, sql } from "../src/server/db";
import { hashPassword } from "../src/server/auth";
import { createLog } from "../src/server/diary";
import { loadDemoCatalog } from "../src/server/tmdb";
import { DEMO_FILMS } from "../src/server/demo-catalog";
import { recordDuel, nextPair } from "../src/server/duels";
import { addMoment, createList, addToList, setWatchlist } from "../src/server/collections";
import { createClub, joinClub, createSession, vote } from "../src/server/clubs";
import { pickColor } from "../src/server/users";
import { DIMENSIONS, MOODS_AFTER, MOODS_BEFORE, VENUES } from "@claquete/shared";

if (process.env.NODE_ENV === "production" && !process.env.FORCE_SEED) {
  console.error("seed bloqueado em produção");
  process.exit(1);
}

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];

const PEOPLE = [
  ["ana", "Ana Lima", "Cinema asiático, café e legendas amarelas."],
  ["bruno", "Bruno Reis", "Terror dos anos 80 e qualquer coisa com sintetizador."],
  ["carla", "Carla Nunes", "Fiz Letras, choro em animação."],
  ["davi", "Davi Souza", "Nolan > todos (aceito debate)."],
  ["elis", "Elis Prado", "Cinema nacional sempre."],
  ["fabio", "Fábio Matos", "Só vejo filme com mais de 2h30."],
] as const;

const REVIEWS = [
  "Saí do cinema sem conseguir falar. A última meia hora é um soco.",
  "Bonito, mas longo demais. O segundo ato se arrasta.",
  "A fotografia sozinha já vale o ingresso.",
  "Revi depois de anos e continua perfeito.",
  "Não entendi o hype. Competente, mas esquecível.",
  "Trilha sonora absurda, ainda está tocando na minha cabeça.",
  "Roteiro redondinho, cada detalhe paga lá na frente.",
  "Assisti cansado e mesmo assim me prendeu do início ao fim.",
];

const MOMENTS = [
  [12, "cena", "A primeira aparição do protagonista — enquadramento perfeito."],
  [34, "trilha", "Essa música entra e muda o filme inteiro."],
  [58, "fala", "A fala que todo mundo cita."],
  [77, "detalhe", "Repara no reflexo do vidro: está tudo ali."],
  [95, "reacao", "Eu gritei aqui."],
] as const;

await loadDemoCatalog();
const ids: string[] = [];
for (const [handle, name, bio] of PEOPLE) {
  const [u] = await db.execute<{ id: string }>(dsql`
    insert into users (handle, display_name, email, password_hash, bio, avatar_color, created_at)
    values (${handle}, ${name}, ${handle + "@claquete.dev"}, ${await hashPassword("claquete123")}, ${bio}, ${pickColor(handle)}, now() - (${Math.floor(rnd() * 50)} || ' days')::interval)
    on conflict do nothing returning id`);
  if (!u) {
    const [x] = await db.execute<{ id: string }>(dsql`select id from users where handle = ${handle}`);
    ids.push(x.id);
    continue;
  }
  ids.push(u.id);
}

// sem nenhum admin na base, a primeira pessoa do seed vira admin (painel /admin)
await db.execute(dsql`update users set role = 'admin' where id = ${ids[0]} and not exists (select 1 from users where role = 'admin')`);

for (const [i, uid] of ids.entries()) {
  const [{ n }] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from logs where user_id = ${uid}`);
  if (n > 0) continue;
  const films = [...DEMO_FILMS].sort(() => rnd() - 0.5).slice(0, 18 + Math.floor(rnd() * 14));
  for (const f of films) {
    const d = new Date(Date.now() - Math.floor(rnd() * 400) * 864e5).toISOString().slice(0, 10);
    const dims: Record<string, number> = {};
    if (rnd() < 0.6) for (const dim of DIMENSIONS) if (rnd() < 0.8) dims[dim.key] = 1 + Math.floor(rnd() * 5);
    await createLog(uid, {
      filmId: f.id,
      watchedOn: d,
      rating: rnd() < 0.9 ? Math.max(1, Math.min(10, Math.round(f.vote - 1 + (rnd() - 0.5) * 5))) : null,
      liked: rnd() < 0.3,
      review: rnd() < 0.35 ? pick(REVIEWS) : null,
      spoilers: rnd() < 0.1,
      moodBefore: rnd() < 0.6 ? pick(MOODS_BEFORE).key : null,
      moodAfter: rnd() < 0.6 ? pick(MOODS_AFTER).key : null,
      venue: rnd() < 0.7 ? pick(VENUES).key : null,
      dims,
    });
  }
  // algumas reassistidas
  for (const f of films.slice(0, 2)) await createLog(uid, { filmId: f.id, watchedOn: new Date().toISOString().slice(0, 10), rating: 1 + Math.floor(rnd() * 10), rewatch: true });
  // duelos
  for (let k = 0; k < 25; k++) {
    const p = await nextPair(uid);
    if (!p) break;
    const fa = DEMO_FILMS.find((x) => x.id === p.a.id)!, fb = DEMO_FILMS.find((x) => x.id === p.b.id)!;
    const aWins = fa.vote + (rnd() - 0.5) * 1.5 > fb.vote;
    await recordDuel(uid, aWins ? p.a.id : p.b.id, aWins ? p.b.id : p.a.id);
  }
  // watchlist
  for (const f of DEMO_FILMS.filter((x) => !films.includes(x)).slice(0, 6)) await setWatchlist(uid, f.id, true);
  // momentos
  if (i % 2 === 0) for (const [m, kind, body] of MOMENTS.slice(0, 3)) await addMoment(uid, { filmId: films[0].id, minute: Math.min(m, films[0].runtime), kind, body });
  // follows
  for (const other of ids) if (other !== uid && rnd() < 0.6) await db.execute(dsql`insert into follows (follower_id, followee_id) values (${uid}, ${other}) on conflict do nothing`);
  // atividade dos últimos dias (para o painel)
  for (let d = 0; d < 40; d++) if (rnd() < 0.45) await db.execute(dsql`insert into activity_days (user_id, day, platform) values (${uid}, current_date - ${d}::int, ${rnd() < 0.5 ? "mobile" : "web"}) on conflict do nothing`);
}

// listas
const [{ n: listCount }] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from lists`);
if (listCount === 0) {
  const l1 = await createList(ids[4], { title: "Brasil essencial", description: "Pra começar a amar cinema nacional.", ranked: true });
  for (const id of [598, 666, 1000837, 4148, 255709]) await addToList(ids[4], l1.id, id);
  const l2 = await createList(ids[1], { title: "Pra ver de luz apagada", description: "Sustos garantidos." });
  for (const id of [694, 348, 539, 419430]) await addToList(ids[1], l2.id, id);
  const l3 = await createList(ids[0], { title: "Ásia em 5 filmes", ranked: false });
  for (const id of [496243, 129, 670, 843, 18148]) await addToList(ids[0], l3.id, id);
}

// cineclube
const [{ n: clubCount }] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from clubs`);
if (clubCount === 0) {
  const c = await createClub(ids[0], { name: "Sessão de Sexta", description: "Toda sexta, 21h, na casa da Ana." });
  const [{ invite_code }] = await db.execute<{ invite_code: string }>(dsql`select invite_code from clubs where id = ${c.id}`);
  for (const u of ids.slice(1, 4)) await joinClub(u, invite_code);
  const s = await createSession(ids[0], c.id, { title: "Sexta, dia 12", scheduledFor: new Date(Date.now() + 4 * 864e5).toISOString(), filmIds: [346, 62, 4977] });
  await vote(ids[1], s.id, 346, true);
  await vote(ids[2], s.id, 4977, true);
  await vote(ids[3], s.id, 346, true);
}

console.log("seed ok:", PEOPLE.map((p) => p[0]).join(", "), "— senha claquete123");
await sql.end();
