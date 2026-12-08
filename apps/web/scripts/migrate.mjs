// Aplica as migrations de ./drizzle. Roda no start do contêiner (docker/entrypoint.sh) e em `npm run db:migrate`.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import path from "node:path";

const url = process.env.DATABASE_URL ?? "postgres://claquete:claquete@127.0.0.1:5433/claquete";
const sql = postgres(url, { max: 1, onnotice: () => {} });
const folder = process.env.MIGRATIONS_DIR ?? path.join(process.cwd(), "drizzle");

for (let i = 1; ; i++) {
  try {
    await sql`select 1`;
    break;
  } catch (e) {
    if (i >= 30) throw e;
    console.log(`banco indisponível (tentativa ${i}/30), aguardando…`);
    await new Promise((r) => setTimeout(r, 2000));
  }
}
await migrate(drizzle(sql), { migrationsFolder: folder });
console.log("migrations ok");
await sql.end();
