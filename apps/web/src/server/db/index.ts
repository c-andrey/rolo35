import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Uma conexão por processo (o dev server do Next recarrega módulos: guarda no globalThis).
const g = globalThis as unknown as { __claqueteSql?: ReturnType<typeof postgres> };

export const sql =
  g.__claqueteSql ??
  postgres(process.env.DATABASE_URL ?? "postgres://claquete:claquete@127.0.0.1:5433/claquete", {
    max: Number(process.env.DB_POOL_MAX ?? 10),
    idle_timeout: 30,
    onnotice: () => {},
    // "dia" das estatísticas (current_date, ::date) no fuso do público
    connection: { TimeZone: process.env.APP_TZ ?? "America/Sao_Paulo" },
  });
if (process.env.NODE_ENV !== "production") g.__claqueteSql = sql;

export const db = drizzle(sql, { schema });
export { schema };
