import type { UserPublic } from "@claquete/shared";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { notFound } from "./http";

export const AVATAR_COLORS = ["#e8a33d", "#d9534f", "#5bc0de", "#7cb342", "#ab47bc", "#ff7043", "#26a69a", "#5c6bc0", "#ec407a"];

export function pickColor(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export function toPublic(u: { id: string; handle: string; displayName?: string; display_name?: string; bio: string | null; avatarColor?: string; avatar_color?: string }): UserPublic {
  return {
    id: u.id,
    handle: u.handle,
    displayName: (u.displayName ?? u.display_name)!,
    bio: u.bio,
    avatarColor: (u.avatarColor ?? u.avatar_color)!,
  };
}

export async function userByHandle(handle: string) {
  const rows = await db.execute<{ id: string; handle: string; display_name: string; bio: string | null; avatar_color: string; created_at: Date; banned_at: Date | null }>(
    dsql`select id, handle, display_name, bio, avatar_color, created_at, banned_at from users where lower(handle) = lower(${handle}) limit 1`,
  );
  const u = rows[0];
  if (!u || u.banned_at) throw notFound("Perfil não encontrado");
  return { ...toPublic(u), createdAt: u.created_at };
}

export async function profileStats(userId: string, viewerId: string | null) {
  const [s] = await db.execute<{
    films: number;
    this_year: number;
    hours: number;
    reviews: number;
    lists: number;
    followers: number;
    following: number;
    watchlist: number;
    i_follow: boolean;
    follows_me: boolean;
  }>(dsql`
    select
      (select count(distinct film_id)::int from logs where user_id = ${userId}) as films,
      (select count(distinct film_id)::int from logs where user_id = ${userId} and watched_on >= date_trunc('year', now())) as this_year,
      (select coalesce(sum(f.runtime), 0)::float / 60 from logs l join films f on f.id = l.film_id where l.user_id = ${userId}) as hours,
      (select count(*)::int from logs where user_id = ${userId} and review is not null and hidden_at is null) as reviews,
      (select count(*)::int from lists where user_id = ${userId} and is_public and hidden_at is null) as lists,
      (select count(*)::int from follows where followee_id = ${userId}) as followers,
      (select count(*)::int from follows where follower_id = ${userId}) as following,
      (select count(*)::int from watchlist where user_id = ${userId}) as watchlist,
      exists(select 1 from follows where follower_id = ${viewerId} and followee_id = ${userId}) as i_follow,
      exists(select 1 from follows where follower_id = ${userId} and followee_id = ${viewerId}) as follows_me
  `);
  return {
    films: s.films,
    thisYear: s.this_year,
    hours: Math.round(s.hours),
    reviews: s.reviews,
    lists: s.lists,
    followers: s.followers,
    following: s.following,
    watchlist: s.watchlist,
    iFollow: s.i_follow,
    followsMe: s.follows_me,
  };
}

export async function follow(followerId: string, handle: string, on: boolean) {
  const target = await userByHandle(handle);
  if (target.id === followerId) return { following: false };
  if (on) {
    await db.execute(dsql`insert into follows (follower_id, followee_id) values (${followerId}, ${target.id}) on conflict do nothing`);
  } else {
    await db.execute(dsql`delete from follows where follower_id = ${followerId} and followee_id = ${target.id}`);
  }
  return { following: on };
}

export async function followList(handle: string, which: "followers" | "following") {
  const u = await userByHandle(handle);
  const rows =
    which === "followers"
      ? await db.execute(dsql`select u.id, u.handle, u.display_name, u.bio, u.avatar_color from follows f join users u on u.id = f.follower_id where f.followee_id = ${u.id} and u.banned_at is null order by f.created_at desc limit 200`)
      : await db.execute(dsql`select u.id, u.handle, u.display_name, u.bio, u.avatar_color from follows f join users u on u.id = f.followee_id where f.follower_id = ${u.id} and u.banned_at is null order by f.created_at desc limit 200`);
  return (rows as unknown as Parameters<typeof toPublic>[0][]).map(toPublic);
}

export async function searchUsers(q: string) {
  const term = `%${q.trim().toLowerCase()}%`;
  const rows = await db.execute(
    dsql`select id, handle, display_name, bio, avatar_color from users where banned_at is null and (lower(handle) like ${term} or lower(display_name) like ${term}) order by handle limit 20`,
  );
  return (rows as unknown as Parameters<typeof toPublic>[0][]).map(toPublic);
}
