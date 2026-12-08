import { z } from "zod";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { HttpError, badRequest } from "./http";
import { hashPassword, verifyPassword, type AuthUser } from "./auth";
import { pickColor } from "./users";
import { leaveClub } from "./clubs";

const RESERVED = new Set(["admin", "api", "login", "cadastro", "sair", "filme", "filmes", "lista", "listas", "busca", "config", "duelos", "pra-hoje", "cineclubes", "u", "app", "suporte", "claquete"]);

export const signupInput = z.object({
  handle: z
    .string()
    .trim()
    .min(3, "Mínimo de 3 caracteres")
    .max(24, "Máximo de 24 caracteres")
    .regex(/^[a-zA-Z0-9_]+$/, "Use só letras, números e _"),
  displayName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(200),
  password: z.string().min(8, "A senha precisa de pelo menos 8 caracteres").max(200),
});

export const loginInput = z.object({
  login: z.string().trim().min(1).max(200), // e-mail ou @handle
  password: z.string().min(1).max(200),
});

export const profileInput = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().max(500).nullable().optional(),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  providers: z.array(z.number().int().positive()).max(40).optional(),
});

export async function signup(input: z.infer<typeof signupInput>) {
  if (RESERVED.has(input.handle.toLowerCase())) throw badRequest("Esse nome de usuário não está disponível");
  const taken = await db.execute<{ handle_taken: boolean; email_taken: boolean }>(dsql`
    select exists(select 1 from users where lower(handle) = lower(${input.handle})) as handle_taken,
           exists(select 1 from users where lower(email) = lower(${input.email})) as email_taken`);
  if (taken[0].handle_taken) throw new HttpError(409, "Esse nome de usuário já existe");
  if (taken[0].email_taken) throw new HttpError(409, "Já existe uma conta com esse e-mail");
  // o primeiro usuário de uma instância nova vira admin (bootstrap do painel)
  const [{ n }] = await db.execute<{ n: number }>(dsql`select count(*)::int as n from users`);
  const [u] = await db.execute<{ id: string }>(dsql`
    insert into users (handle, display_name, email, password_hash, avatar_color, role)
    values (${input.handle}, ${input.displayName}, ${input.email}, ${await hashPassword(input.password)}, ${pickColor(input.handle)}, ${n === 0 ? "admin" : "user"})
    returning id`);
  return u.id;
}

export async function login(input: z.infer<typeof loginInput>) {
  const l = input.login.replace(/^@/, "");
  const [u] = await db.execute<{ id: string; password_hash: string; banned_at: Date | null }>(dsql`
    select id, password_hash, banned_at from users where lower(email) = lower(${l}) or lower(handle) = lower(${l}) limit 1`);
  // compara mesmo sem usuário (tempo constante aproximado)
  const ok = await verifyPassword(input.password, u?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==");
  if (!u || !ok) throw new HttpError(401, "E-mail/usuário ou senha incorretos");
  if (u.banned_at) throw new HttpError(403, "Conta suspensa");
  return u.id;
}

export async function updateProfile(userId: string, input: z.infer<typeof profileInput>) {
  await db.execute(dsql`update users set
    display_name = coalesce(${input.displayName ?? null}, display_name),
    bio = case when ${input.bio === undefined} then bio else ${input.bio ?? null} end,
    avatar_color = coalesce(${input.avatarColor ?? null}, avatar_color),
    providers = coalesce(${input.providers ? `{${input.providers.join(",")}}` : null}::integer[], providers)
    where id = ${userId}`);
}

export const passwordInput = z.object({ current: z.string().min(1), next: z.string().min(8).max(200) });

export async function changePassword(userId: string, input: z.infer<typeof passwordInput>) {
  const [u] = await db.execute<{ password_hash: string }>(dsql`select password_hash from users where id = ${userId}`);
  if (!(await verifyPassword(input.current, u.password_hash))) throw badRequest("Senha atual incorreta");
  await db.execute(dsql`update users set password_hash = ${await hashPassword(input.next)} where id = ${userId}`);
}

export function meJson(u: AuthUser) {
  return { id: u.id, handle: u.handle, displayName: u.displayName, email: u.email, role: u.role, avatarColor: u.avatarColor, bio: u.bio, providers: u.providers };
}

/** LGPD: exportação de todos os dados da pessoa. */
export async function exportData(userId: string) {
  const q = async (s: ReturnType<typeof dsql>) => [...(await db.execute(s))];
  return {
    profile: (await q(dsql`select handle, display_name, email, bio, created_at from users where id = ${userId}`))[0],
    logs: await q(dsql`select l.*, f.title from logs l join films f on f.id = l.film_id where user_id = ${userId} order by watched_on`),
    watchlist: await q(dsql`select w.created_at, f.id, f.title from watchlist w join films f on f.id = w.film_id where user_id = ${userId}`),
    lists: await q(dsql`select l.*, array(select film_id from list_items i where i.list_id = l.id order by position) as films from lists l where user_id = ${userId}`),
    moments: await q(dsql`select * from moments where user_id = ${userId}`),
    duels: await q(dsql`select winner_id, loser_id, created_at from duels where user_id = ${userId}`),
  };
}

export async function deleteAccount(userId: string, password: string) {
  const [u] = await db.execute<{ password_hash: string }>(dsql`select password_hash from users where id = ${userId}`);
  if (!(await verifyPassword(password, u.password_hash))) throw badRequest("Senha incorreta");
  // cineclubes que a pessoa criou passam para o membro mais antigo (ou somem se ela era a única)
  const owned = await db.execute<{ id: number }>(dsql`select id from clubs where owner_id = ${userId}`);
  for (const c of owned) await leaveClub(userId, Number(c.id));
  await db.execute(dsql`delete from users where id = ${userId}`);
}
