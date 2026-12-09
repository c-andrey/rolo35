// Gamificação: XP derivado das ações (com limites diários contra farm), nível, sequência semanal,
// missões da semana (resgatadas em mission_claims) e liga semanal entre quem você segue.
import { sql as dsql, type SQL } from "drizzle-orm";
import { LEVELS, XP_RULES, isoWeek, levelFor, missionsForWeek, type MissionKey, type XpSource } from "@claquete/shared";
import { db } from "./db";
import { badRequest } from "./http";
import { challenges } from "./insights";
import { toPublic } from "./users";

const XP = Object.fromEntries(XP_RULES.map((r) => [r.key, r.xp])) as Record<XpSource, number>;

type Breakdown = Partial<Record<XpSource, number>>;

/** XP por fonte para vários usuários desde `since` (null = desde sempre). Desafios ficam de fora (caros). */
async function xpBySource(ids: string[], since: string | null): Promise<Map<string, Breakdown>> {
  const out = new Map<string, Breakdown>(ids.map((id) => [id, {}]));
  if (!ids.length) return out;
  const from: SQL = dsql`${since ?? "-infinity"}::timestamptz`;
  const rows = await db.execute<{ user_id: string; source: XpSource; xp: number }>(dsql`
    with lg as (
      select user_id, review, dims, mood_after,
             row_number() over (partition by user_id, created_at::date order by created_at, id) as rn
      from logs where user_id in ${ids} and hidden_at is null and created_at >= ${from}
    ),
    lg10 as (select * from lg where rn <= 10),
    mo as (select user_id, least(count(*), 10) as n from moments where user_id in ${ids} and hidden_at is null and created_at >= ${from} group by user_id, created_at::date),
    du as (select user_id, least(count(*), 40) as n from duels where user_id in ${ids} and created_at >= ${from} group by user_id, created_at::date)
    select user_id, 'log' as source, (count(*) * ${XP.log})::int as xp from lg10 group by 1
    union all select user_id, 'review', (count(*) * ${XP.review})::int from lg10 where length(coalesce(review, '')) >= 80 group by 1
    union all select user_id, 'dims', (count(*) * ${XP.dims})::int from lg10 where (select count(*) from jsonb_object_keys(dims)) >= 3 group by 1
    union all select user_id, 'mood', (count(*) * ${XP.mood})::int from lg10 where mood_after is not null group by 1
    union all select user_id, 'moment', (sum(n) * ${XP.moment})::int from mo group by 1
    union all select user_id, 'duel', (sum(n) * ${XP.duel})::int from du group by 1
    union all select l.user_id, 'list', (count(*) * ${XP.list})::int from lists l
      where l.user_id in ${ids} and l.hidden_at is null and l.created_at >= ${from}
        and (select count(*) from list_items i where i.list_id = l.id) >= 3 group by 1
    union all select g.user_id, 'like', (count(*) * ${XP.like})::int from log_likes k join logs g on g.id = k.log_id
      where g.user_id in ${ids} and k.user_id <> g.user_id and k.created_at >= ${from} group by 1
    union all select user_id, 'game', (count(*) * ${XP.game})::int from game_plays
      where user_id in ${ids} and day is not null and status = 'won' and finished_at >= ${from} group by 1
    union all select user_id, 'mission', (count(*) * ${XP.mission})::int from mission_claims
      where user_id in ${ids} and created_at >= ${from} group by 1`);
  for (const r of rows) out.get(r.user_id)![r.source] = r.xp;
  return out;
}

const sum = (b: Breakdown) => Object.values(b).reduce((a, n) => a + (n ?? 0), 0);

async function weekStart() {
  const [r] = await db.execute<{ ws: string; today: string }>(
    dsql`select date_trunc('week', now())::timestamptz::text as ws, to_char(now(), 'YYYY-MM-DD') as today`,
  );
  return { since: r.ws, week: isoWeek(r.today) };
}

/** Sequência semanal: semanas seguidas (segunda a domingo) com pelo menos um filme registrado. */
async function weeklyStreak(userId: string) {
  const rows = await db.execute<{ w: string }>(dsql`
    select distinct to_char(date_trunc('week', created_at), 'YYYY-MM-DD') as w
    from logs where user_id = ${userId} order by w desc limit 520`);
  const [now] = await db.execute<{ w: string }>(dsql`select to_char(date_trunc('week', now()), 'YYYY-MM-DD') as w`);
  const weeks = new Set(rows.map((r) => r.w));
  const back = (ymd: string, n: number) => new Date(Date.parse(ymd + "T12:00:00Z") - n * 7 * 86400000).toISOString().slice(0, 10);
  const thisWeek = weeks.has(now.w);
  let start = thisWeek ? now.w : back(now.w, 1);
  let streak = 0;
  while (weeks.has(start)) {
    streak++;
    start = back(start, 1);
  }
  // recorde
  const sorted = [...weeks].sort();
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i && back(sorted[i], 1) === sorted[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return { weeks: streak, best, safeThisWeek: thisWeek, atRisk: !thisWeek && streak > 0 };
}

/** Progresso de cada missão possível na semana corrente. */
async function missionProgress(userId: string, since: string): Promise<Record<MissionKey, number>> {
  const [s] = await db.execute<Record<MissionKey, number>>(dsql`
    with l as (
      select g.*, f.year, f.countries from logs g join films f on f.id = g.film_id
      where g.user_id = ${userId} and g.created_at >= ${since}::timestamptz
    )
    select
      (select count(*)::int from l) as tres_filmes,
      (select count(*)::int from l where length(coalesce(review, '')) >= 80) as resenha,
      (select count(*)::int from duels where user_id = ${userId} and created_at >= ${since}::timestamptz) as duelos,
      (select count(*)::int from moments where user_id = ${userId} and created_at >= ${since}::timestamptz) as momentos,
      (select count(*)::int from l where year < 1980) as classico,
      (select count(*)::int from l where 'BR' = any(countries)) as nacional,
      (select count(*)::int from l where cardinality(countries) > 0 and not ('US' = any(countries))) as fora_eua,
      (select count(*)::int from l where (select count(*) from jsonb_object_keys(dims)) >= 3) as aspectos,
      (select count(*)::int from l where venue = 'cinema') as cinema,
      (select count(*)::int from log_likes k join logs g on g.id = k.log_id
         where k.user_id = ${userId} and g.user_id <> ${userId} and k.created_at >= ${since}::timestamptz) as curtir,
      (select count(*)::int from lists x where x.user_id = ${userId} and x.created_at >= ${since}::timestamptz
         and (select count(*) from list_items i where i.list_id = x.id) >= 3) as lista,
      (select count(*)::int from l where mood_after is not null) as humor`);
  return s;
}

export async function weeklyMissions(userId: string) {
  const { since, week } = await weekStart();
  const [prog, claimed] = await Promise.all([
    missionProgress(userId, since),
    db.execute<{ mission: string }>(dsql`select mission from mission_claims where user_id = ${userId} and week = ${week}`),
  ]);
  const got = new Set(claimed.map((c) => c.mission));
  return {
    week,
    missions: missionsForWeek(week).map((m) => {
      const value = Math.min(prog[m.key] ?? 0, m.goal);
      return { ...m, value, done: value >= m.goal, claimed: got.has(m.key), xp: XP.mission };
    }),
  };
}

export async function claimMission(userId: string, key: string) {
  const { week, missions } = await weeklyMissions(userId);
  const m = missions.find((x) => x.key === key);
  if (!m) throw badRequest("Essa missão não é desta semana");
  if (!m.done) throw badRequest("Missão ainda não concluída");
  await db.execute(dsql`insert into mission_claims (user_id, week, mission) values (${userId}, ${week}, ${key}) on conflict do nothing`);
  return progress(userId);
}

/** Liga da semana: você + quem você segue, por XP ganho desde segunda. */
export async function league(userId: string) {
  const { since } = await weekStart();
  const people = await db.execute<{ id: string; handle: string; display_name: string; bio: string | null; avatar_color: string }>(dsql`
    select id, handle, display_name, bio, avatar_color from users
    where banned_at is null and (id = ${userId} or id in (select followee_id from follows where follower_id = ${userId}))
    limit 60`);
  const xp = await xpBySource(people.map((p) => p.id), since);
  const rows = people
    .map((p) => ({ user: toPublic(p), xp: sum(xp.get(p.id) ?? {}), me: p.id === userId }))
    .sort((a, b) => b.xp - a.xp || a.user.handle.localeCompare(b.user.handle));
  return rows.map((r, i) => ({ ...r, position: i + 1 }));
}

/** Tudo que a tela de progresso precisa. */
export async function progress(userId: string) {
  const { since } = await weekStart();
  const [all, week, ch, streak, missions] = await Promise.all([
    xpBySource([userId], null),
    xpBySource([userId], since),
    challenges(userId),
    weeklyStreak(userId),
    weeklyMissions(userId),
  ]);
  const breakdown: Breakdown = { ...all.get(userId) };
  const doneChallenges = ch.filter((c) => c.done).length;
  if (doneChallenges) breakdown.challenge = doneChallenges * XP.challenge;
  const total = sum(breakdown);
  return {
    level: levelFor(total),
    levels: LEVELS,
    weekXp: sum(week.get(userId) ?? {}),
    breakdown: XP_RULES.map((r) => ({ ...r, total: breakdown[r.key] ?? 0 })),
    streak,
    ...missions,
  };
}

/** Nível público (perfil de qualquer pessoa): só o XP total. */
export async function publicLevel(userId: string) {
  const [all, ch] = await Promise.all([xpBySource([userId], null), challenges(userId)]);
  return levelFor(sum(all.get(userId) ?? {}) + ch.filter((c) => c.done).length * XP.challenge);
}

/** Roda uma ação e devolve quanto XP ela rendeu (para o "+17 XP" e o "subiu de nível!" na tela). */
export async function withXp<T>(userId: string, fn: () => Promise<T>) {
  const before = await publicLevel(userId);
  const result = await fn();
  const after = await publicLevel(userId);
  const gain = { gained: after.xp - before.xp, level: after.level, title: after.title, levelUp: after.level > before.level };
  return { result, gain };
}
export type XpGain = Awaited<ReturnType<typeof withXp>>["gain"];
