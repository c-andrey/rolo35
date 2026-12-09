import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ───────────── Usuários e sessões ─────────────

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    handle: text("handle").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    bio: text("bio"),
    avatarColor: text("avatar_color").notNull().default("#e8a33d"),
    role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
    /** ids de provedor TMDB que a pessoa assina (filtra o "Pra hoje"). */
    providers: integer("providers").array().notNull().default(sql`'{}'::integer[]`),
    bannedAt: timestamp("banned_at", { withTimezone: true }),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("users_handle_uq").on(sql`lower(${t.handle})`),
    uniqueIndex("users_email_uq").on(sql`lower(${t.email})`),
    index("users_created_idx").on(t.createdAt),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    /** sha256 do token (o token em si nunca é gravado). */
    id: text("id").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform", { enum: ["web", "mobile"] }).notNull().default("web"),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Um registro por usuário/dia/plataforma com atividade autenticada → DAU/MAU no admin. */
export const activityDays = pgTable(
  "activity_days",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    platform: text("platform").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day, t.platform] }), index("activity_day_idx").on(t.day)],
);

// ───────────── Catálogo (cópia local do TMDB) ─────────────

export const films = pgTable(
  "films",
  {
    id: integer("id").primaryKey(), // id TMDB
    title: text("title").notNull(),
    originalTitle: text("original_title").notNull(),
    year: smallint("year"),
    releaseDate: date("release_date"),
    runtime: smallint("runtime"),
    posterPath: text("poster_path"),
    backdropPath: text("backdrop_path"),
    overview: text("overview").notNull().default(""),
    tagline: text("tagline"),
    genres: integer("genres").array().notNull().default(sql`'{}'::integer[]`),
    countries: text("countries").array().notNull().default(sql`'{}'::text[]`),
    languages: text("languages").array().notNull().default(sql`'{}'::text[]`),
    directors: jsonb("directors").$type<{ id: number; name: string }[]>().notNull().default([]),
    cast: jsonb("cast").$type<{ id: number; name: string; character?: string; profilePath?: string | null }[]>().notNull().default([]),
    voteAverage: real("vote_average"),
    popularity: real("popularity"),
    trailerKey: text("trailer_key"),
    source: text("source", { enum: ["tmdb", "demo"] }).notNull().default("tmdb"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("films_title_idx").on(t.title)],
);

/** Cache genérico de respostas do TMDB (busca, listas, provedores). */
export const tmdbCache = pgTable("tmdb_cache", {
  key: text("key").primaryKey(),
  data: jsonb("data").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

// ───────────── Diário ─────────────

export const logs = pgTable(
  "logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    watchedOn: date("watched_on").notNull(),
    rating: smallint("rating"), // 1..10 (meia estrela)
    liked: boolean("liked").notNull().default(false),
    rewatch: boolean("rewatch").notNull().default(false),
    review: text("review"),
    spoilers: boolean("spoilers").notNull().default(false), // marcado pelo autor
    // Análise de spoiler por IA (src/server/spoilers.ts): null = sem análise, pending, clean, spoiler, error.
    spoilerAi: text("spoiler_ai"),
    spoilerAiReason: text("spoiler_ai_reason"),
    spoilerAiBy: text("spoiler_ai_by"), // modelo que decidiu, ou "admin"
    spoilerAiAt: timestamp("spoiler_ai_at", { withTimezone: true }),
    spoilerAiTries: smallint("spoiler_ai_tries").notNull().default(0),
    moodBefore: text("mood_before"),
    moodAfter: text("mood_after"),
    dims: jsonb("dims").$type<Record<string, number>>().notNull().default({}),
    venue: text("venue"),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }), // moderação
    createdAt: createdAt(),
  },
  (t) => [
    index("logs_user_idx").on(t.userId, t.watchedOn),
    index("logs_film_idx").on(t.filmId),
    index("logs_created_idx").on(t.createdAt),
    index("logs_spoiler_ai_idx").on(t.spoilerAi),
  ],
);

export const logLikes = pgTable(
  "log_likes",
  {
    logId: bigint("log_id", { mode: "number" }).notNull().references(() => logs.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.logId, t.userId] })],
);

export const logComments = pgTable(
  "log_comments",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    logId: bigint("log_id", { mode: "number" }).notNull().references(() => logs.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("log_comments_log_idx").on(t.logId)],
);

export const watchlist = pgTable(
  "watchlist",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.filmId] })],
);

export const lists = pgTable(
  "lists",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    ranked: boolean("ranked").notNull().default(false),
    isPublic: boolean("is_public").notNull().default(true),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("lists_user_idx").on(t.userId)],
);

export const listItems = pgTable(
  "list_items",
  {
    listId: bigint("list_id", { mode: "number" }).notNull().references(() => lists.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    position: integer("position").notNull(),
    note: text("note"),
  },
  (t) => [primaryKey({ columns: [t.listId, t.filmId] })],
);

export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    followeeId: uuid("followee_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.followeeId] }), index("follows_followee_idx").on(t.followeeId)],
);

// ───────────── Features próprias ─────────────

/** Duelos: "qual você prefere?" — gera o ranking pessoal por Elo. */
export const duels = pgTable(
  "duels",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    winnerId: integer("winner_id").notNull().references(() => films.id),
    loserId: integer("loser_id").notNull().references(() => films.id),
    createdAt: createdAt(),
  },
  (t) => [index("duels_user_idx").on(t.userId)],
);

export const filmElo = pgTable(
  "film_elo",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    elo: real("elo").notNull(),
    matches: integer("matches").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.filmId] })],
);

/** Momentos: nota presa a um minuto do filme (com escudo de spoiler por minuto). */
export const moments = pgTable(
  "moments",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    minute: smallint("minute").notNull(),
    kind: text("kind").notNull().default("cena"),
    body: text("body").notNull(),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("moments_film_idx").on(t.filmId, t.minute), index("moments_user_idx").on(t.userId)],
);

/** Cineclubes: grupos que escolhem juntos o que ver. */
export const clubs = pgTable("clubs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  inviteCode: text("invite_code").notNull().unique(),
  ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

export const clubMembers = pgTable(
  "club_members",
  {
    clubId: bigint("club_id", { mode: "number" }).notNull().references(() => clubs.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "member"] }).notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.clubId, t.userId] }), index("club_members_user_idx").on(t.userId)],
);

/** Uma "sessão" do cineclube: votação por aprovação entre filmes propostos, com data marcada. */
export const clubSessions = pgTable(
  "club_sessions",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    clubId: bigint("club_id", { mode: "number" }).notNull().references(() => clubs.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    status: text("status", { enum: ["voting", "decided", "done"] }).notNull().default("voting"),
    winnerFilmId: integer("winner_film_id").references(() => films.id),
    createdBy: uuid("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("club_sessions_club_idx").on(t.clubId)],
);

export const sessionOptions = pgTable(
  "session_options",
  {
    sessionId: bigint("session_id", { mode: "number" }).notNull().references(() => clubSessions.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    proposedBy: uuid("proposed_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.filmId] })],
);

export const sessionVotes = pgTable(
  "session_votes",
  {
    sessionId: bigint("session_id", { mode: "number" }).notNull().references(() => clubSessions.id, { onDelete: "cascade" }),
    filmId: integer("film_id").notNull().references(() => films.id),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.filmId, t.userId] })],
);

// ───────────── Moderação ─────────────

export const reports = pgTable(
  "reports",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    reporterId: uuid("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type", { enum: ["log", "comment", "moment", "list", "user"] }).notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason").notNull(),
    status: text("status", { enum: ["open", "resolved", "dismissed"] }).notNull().default("open"),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("reports_status_idx").on(t.status, t.createdAt)],
);

// ───────────── Gamificação ─────────────

/** Missões da semana resgatadas (cada uma vale XP uma vez por semana ISO). O resto do XP é derivado. */
export const missionClaims = pgTable(
  "mission_claims",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    week: text("week").notNull(), // "2026-W50"
    mission: text("mission").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.week, t.mission] }), index("mission_claims_created_idx").on(t.createdAt)],
);

// ───────────── Minijogos (Fotograma, Filmografia, Elenco) ─────────────

/** Desafio do dia: sorteado na primeira requisição do dia e igual para todo mundo. */
export const gameDaily = pgTable(
  "game_daily",
  {
    game: text("game").notNull(),
    day: date("day").notNull(),
    target: jsonb("target").$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.game, t.day] })],
);

/** Uma partida. day = null é treino livre (não vale XP). O alvo fica só no servidor até a partida acabar. */
export const gamePlays = pgTable(
  "game_plays",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    game: text("game").notNull(),
    day: date("day"),
    target: jsonb("target").$type<Record<string, unknown>>().notNull(),
    state: jsonb("state").$type<Record<string, unknown>>().notNull().default({}),
    status: text("status", { enum: ["playing", "won", "lost"] }).notNull().default("playing"),
    score: integer("score").notNull().default(0),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("game_plays_daily_uq").on(t.userId, t.game, t.day).where(sql`${t.day} is not null`),
    index("game_plays_user_idx").on(t.userId, t.startedAt),
  ],
);
