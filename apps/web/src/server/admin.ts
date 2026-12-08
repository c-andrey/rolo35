// Painel administrativo: estatísticas de uso, conteúdo, moderação.
import { z } from "zod";
import { sql as dsql } from "drizzle-orm";
import { GENRES } from "@claquete/shared";
import { db } from "./db";
import { badRequest, notFound } from "./http";
import { posterUrl } from "./tmdb";

export async function overview() {
  const [k] = await db.execute<{
    users: number;
    users_7d: number;
    users_30d: number;
    dau: number;
    wau: number;
    mau: number;
    logs: number;
    logs_7d: number;
    reviews: number;
    lists: number;
    moments: number;
    duels: number;
    clubs: number;
    films: number;
    open_reports: number;
    mobile_mau: number;
    web_mau: number;
  }>(dsql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from users where created_at > now() - interval '7 days') as users_7d,
      (select count(*)::int from users where created_at > now() - interval '30 days') as users_30d,
      (select count(distinct user_id)::int from activity_days where day = current_date) as dau,
      (select count(distinct user_id)::int from activity_days where day > current_date - 7) as wau,
      (select count(distinct user_id)::int from activity_days where day > current_date - 30) as mau,
      (select count(*)::int from logs) as logs,
      (select count(*)::int from logs where created_at > now() - interval '7 days') as logs_7d,
      (select count(*)::int from logs where review is not null) as reviews,
      (select count(*)::int from lists) as lists,
      (select count(*)::int from moments) as moments,
      (select count(*)::int from duels) as duels,
      (select count(*)::int from clubs) as clubs,
      (select count(*)::int from films) as films,
      (select count(*)::int from reports where status = 'open') as open_reports,
      (select count(distinct user_id)::int from activity_days where day > current_date - 30 and platform = 'mobile') as mobile_mau,
      (select count(distinct user_id)::int from activity_days where day > current_date - 30 and platform = 'web') as web_mau`);
  return k;
}

/** Séries diárias dos últimos N dias (cadastros, ativos, registros). */
export async function timeseries(days = 30) {
  const rows = await db.execute<{ day: string; signups: number; active: number; logs: number; reviews: number }>(dsql`
    with d as (select generate_series(current_date - (${days}::int - 1), current_date, interval '1 day')::date as day)
    select d.day::text as day,
      (select count(*)::int from users u where u.created_at::date = d.day) as signups,
      (select count(distinct a.user_id)::int from activity_days a where a.day = d.day) as active,
      (select count(*)::int from logs l where l.created_at::date = d.day) as logs,
      (select count(*)::int from logs l where l.created_at::date = d.day and l.review is not null) as reviews
    from d order by d.day`);
  return rows;
}

/** Retenção por coorte semanal: % de quem se cadastrou na semana X e voltou na semana X+n. */
export async function retention(weeks = 8) {
  const rows = await db.execute<{ cohort: string; size: number; w: number; active: number }>(dsql`
    with c as (
      select id, date_trunc('week', created_at)::date as cohort from users where created_at > now() - (${weeks}::int * interval '1 week')
    ), a as (
      select distinct c.cohort, c.id, ((date_trunc('week', ad.day)::date - c.cohort) / 7)::int as w
      from c join activity_days ad on ad.user_id = c.id
    )
    select c.cohort::text, count(distinct c.id)::int as size, a.w, count(distinct a.id)::int as active
    from c left join a on a.cohort = c.cohort and a.id = c.id
    group by c.cohort, a.w order by c.cohort, a.w`);
  const map = new Map<string, { cohort: string; size: number; weeks: number[] }>();
  for (const r of rows) {
    const e = map.get(r.cohort) ?? { cohort: r.cohort, size: 0, weeks: [] };
    if (r.w == null) {
      map.set(r.cohort, e);
      continue;
    }
    e.weeks[r.w] = r.active;
    map.set(r.cohort, e);
  }
  const sizes = await db.execute<{ cohort: string; n: number }>(dsql`
    select date_trunc('week', created_at)::date::text as cohort, count(*)::int as n from users
    where created_at > now() - (${weeks}::int * interval '1 week') group by 1`);
  for (const s of sizes) {
    const e = map.get(s.cohort);
    if (e) e.size = s.n;
  }
  return [...map.values()].map((e) => ({ ...e, weeks: Array.from({ length: e.weeks.length }, (_, i) => e.weeks[i] ?? 0) }));
}

export async function topContent() {
  const films = await db.execute<{ id: number; title: string; year: number | null; poster_path: string | null; n: number; avg: number | null }>(dsql`
    select f.id, f.title, f.year, f.poster_path, count(*)::int as n, avg(l.rating)::float as avg
    from logs l join films f on f.id = l.film_id where l.created_at > now() - interval '30 days'
    group by f.id order by n desc limit 10`);
  const genres = await db.execute<{ g: number; n: number }>(dsql`
    select g, count(*)::int as n from logs l join films f on f.id = l.film_id, unnest(f.genres) g group by g order by n desc limit 10`);
  const moods = await db.execute<{ mood: string; n: number }>(dsql`
    select mood_before as mood, count(*)::int as n from logs where mood_before is not null group by 1 order by n desc`);
  const features = await db.execute<{ feature: string; users: number }>(dsql`
    select 'Notas por aspecto' as feature, count(distinct user_id)::int as users from logs where dims <> '{}'::jsonb
    union all select 'Humor', count(distinct user_id)::int from logs where mood_before is not null or mood_after is not null
    union all select 'Duelos', count(distinct user_id)::int from duels
    union all select 'Momentos', count(distinct user_id)::int from moments
    union all select 'Cineclubes', count(distinct user_id)::int from club_members
    union all select 'Listas', count(distinct user_id)::int from lists`);
  const venues = await db.execute<{ venue: string; n: number }>(dsql`select venue, count(*)::int as n from logs where venue is not null group by 1 order by n desc`);
  return {
    films: films.map((f) => ({ film: { id: f.id, title: f.title, year: f.year, posterPath: f.poster_path, posterUrl: posterUrl(f.poster_path) }, logs: f.n, avg: f.avg })),
    genres: genres.map((g) => ({ name: GENRES[g.g] ?? String(g.g), count: g.n })),
    moods,
    features,
    venues,
  };
}

export async function listUsers(q: string, page = 1) {
  const term = `%${q.trim().toLowerCase()}%`;
  const rows = await db.execute<{ id: string; handle: string; display_name: string; email: string; role: string; created_at: Date; last_seen_at: Date | null; banned_at: Date | null; logs: number }>(dsql`
    select u.id, u.handle, u.display_name, u.email, u.role, u.created_at, u.last_seen_at, u.banned_at,
      (select count(*)::int from logs l where l.user_id = u.id) as logs
    from users u where ${q.trim() === ""} or lower(u.handle) like ${term} or lower(u.email) like ${term} or lower(u.display_name) like ${term}
    order by u.created_at desc limit 50 offset ${(page - 1) * 50}`);
  return rows.map((r) => ({
    id: r.id,
    handle: r.handle,
    displayName: r.display_name,
    email: r.email,
    role: r.role,
    createdAt: new Date(r.created_at).toISOString(),
    lastSeenAt: r.last_seen_at ? new Date(r.last_seen_at).toISOString() : null,
    banned: !!r.banned_at,
    logs: r.logs,
  }));
}

export const userAction = z.object({ action: z.enum(["ban", "unban", "make_admin", "remove_admin"]) });

export async function actOnUser(adminId: string, userId: string, action: z.infer<typeof userAction>["action"]) {
  if (adminId === userId) throw badRequest("Você não pode alterar a própria conta por aqui");
  const [u] = await db.execute(dsql`select 1 from users where id = ${userId}`);
  if (!u) throw notFound();
  if (action === "ban") {
    await db.execute(dsql`update users set banned_at = now() where id = ${userId}`);
    await db.execute(dsql`delete from sessions where user_id = ${userId}`);
  } else if (action === "unban") await db.execute(dsql`update users set banned_at = null where id = ${userId}`);
  else if (action === "make_admin") await db.execute(dsql`update users set role = 'admin' where id = ${userId}`);
  else await db.execute(dsql`update users set role = 'user' where id = ${userId}`);
}

// ───────── Denúncias ─────────

export const reportInput = z.object({
  targetType: z.enum(["log", "comment", "moment", "list", "user"]),
  targetId: z.string().min(1).max(64),
  reason: z.string().trim().min(3).max(500),
});

export async function createReport(userId: string, input: z.infer<typeof reportInput>) {
  await db.execute(dsql`insert into reports (reporter_id, target_type, target_id, reason) values (${userId}, ${input.targetType}, ${input.targetId}, ${input.reason})`);
}

export async function listReports(status: "open" | "resolved" | "dismissed" = "open") {
  const rows = await db.execute<{ id: number; target_type: string; target_id: string; reason: string; status: string; created_at: Date; reporter: string; preview: string | null }>(dsql`
    select r.id, r.target_type, r.target_id, r.reason, r.status, r.created_at, u.handle as reporter,
      case r.target_type
        when 'log' then (select coalesce(l.review, '(sem texto)') from logs l where l.id::text = r.target_id)
        when 'comment' then (select c.body from log_comments c where c.id::text = r.target_id)
        when 'moment' then (select m.body from moments m where m.id::text = r.target_id)
        when 'list' then (select l.title from lists l where l.id::text = r.target_id)
        when 'user' then (select x.handle || ' — ' || coalesce(x.bio, '') from users x where x.id::text = r.target_id)
      end as preview
    from reports r join users u on u.id = r.reporter_id where r.status = ${status} order by r.created_at desc limit 100`);
  return rows.map((r) => ({ id: Number(r.id), targetType: r.target_type, targetId: r.target_id, reason: r.reason, status: r.status, createdAt: new Date(r.created_at).toISOString(), reporter: r.reporter, preview: r.preview }));
}

export const resolveInput = z.object({ action: z.enum(["hide", "dismiss"]) });

/** hide = esconde o conteúdo denunciado (ou bane o usuário) e resolve; dismiss = arquiva. */
export async function resolveReport(adminId: string, reportId: number, action: "hide" | "dismiss") {
  const [r] = await db.execute<{ target_type: string; target_id: string }>(dsql`select target_type, target_id from reports where id = ${reportId}`);
  if (!r) throw notFound();
  if (action === "hide") {
    const t = r.target_type;
    if (t === "log") await db.execute(dsql`update logs set hidden_at = now() where id::text = ${r.target_id}`);
    if (t === "comment") await db.execute(dsql`update log_comments set hidden_at = now() where id::text = ${r.target_id}`);
    if (t === "moment") await db.execute(dsql`update moments set hidden_at = now() where id::text = ${r.target_id}`);
    if (t === "list") await db.execute(dsql`update lists set hidden_at = now() where id::text = ${r.target_id}`);
    if (t === "user") await actOnUser(adminId, r.target_id, "ban");
  }
  // resolve todas as denúncias abertas do mesmo alvo de uma vez
  await db.execute(dsql`
    update reports set status = ${action === "hide" ? "resolved" : "dismissed"}, resolved_by = ${adminId}, resolved_at = now()
    where target_type = ${r.target_type} and target_id = ${r.target_id} and status = 'open'`);
}
