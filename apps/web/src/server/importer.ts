// Importação de histórico (CSV de outro diário, já interpretado no cliente por readImport()).
// Casa cada linha com um filme do TMDB por título + ano e grava no diário ou na watchlist.
import { z } from "zod";
import { sql as dsql } from "drizzle-orm";
import { db } from "./db";
import { searchFilms } from "./tmdb";
import { createLog } from "./diary";
import { setWatchlist } from "./collections";

export const importInput = z.object({
  kind: z.enum(["diary", "watchlist"]),
  rows: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        year: z.number().int().min(1870).max(2100).nullable(),
        rating: z.number().int().min(1).max(10).nullable(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        rewatch: z.boolean(),
        review: z.string().max(10000).nullable(),
      }),
    )
    .max(50),
});

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

async function match(title: string, year: number | null) {
  const { results } = await searchFilms(title);
  if (!results.length) return null;
  if (year) {
    const exactYear = results.filter((r) => r.year === year);
    const near = exactYear.length ? exactYear : results.filter((r) => r.year && Math.abs(r.year - year) <= 1);
    if (near.length) return near.find((r) => norm(r.title) === norm(title)) ?? near[0];
    return null; // ano não bate: melhor não importar errado
  }
  return results.find((r) => norm(r.title) === norm(title)) ?? results[0];
}

export async function importRows(userId: string, input: z.infer<typeof importInput>) {
  const out = { imported: 0, skipped: 0, notFound: [] as string[] };
  const today = new Date().toISOString().slice(0, 10);
  for (const r of input.rows) {
    const film = await match(r.title, r.year).catch(() => null);
    if (!film) {
      out.notFound.push(r.year ? `${r.title} (${r.year})` : r.title);
      continue;
    }
    if (input.kind === "watchlist") {
      await setWatchlist(userId, film.id, true);
      out.imported++;
      continue;
    }
    const date = r.date && r.date <= today ? r.date : today;
    // idempotente: mesma pessoa + filme + data não duplica (dá para reimportar o mesmo arquivo)
    const dup = await db.execute(dsql`select 1 from logs where user_id = ${userId} and film_id = ${film.id} and watched_on = ${date} limit 1`);
    if (dup.length) {
      out.skipped++;
      continue;
    }
    await createLog(userId, { filmId: film.id, watchedOn: date, rating: r.rating, rewatch: r.rewatch || undefined, review: r.review });
    out.imported++;
  }
  return out;
}
