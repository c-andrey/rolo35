// Parser de CSV (RFC 4180: aspas, vírgula/; e quebras de linha dentro de aspas) + leitura de exportações
// de outros diários (Letterboxd: diary.csv, watched.csv, ratings.csv, watchlist.csv; Filmow e planilhas genéricas).

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.slice(0, src.indexOf("\n") >>> 0);
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

export interface ImportRow {
  title: string;
  year: number | null;
  rating: number | null; // 1..10
  date: string | null; // YYYY-MM-DD
  rewatch: boolean;
  review: string | null;
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const COLS = {
  title: ["name", "title", "titulo", "título", "filme", "film", "movie"],
  year: ["year", "ano", "release year"],
  rating: ["rating", "nota", "rating10", "your rating", "avaliacao", "avaliação"],
  date: ["watched date", "data", "date watched", "assistido em", "watched", "date"],
  rewatch: ["rewatch", "reassistido", "rever"],
  review: ["review", "resenha", "comentario", "comentário"],
};

function toDate(v: string): string | null {
  const s = v.trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/); // dd/mm/aaaa
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}

/** Interpreta as linhas de um CSV de diário/watchlist. Nota em 0.5–5 (estrelas) ou 1–10. */
export function readImport(rows: string[][]): { kind: "diary" | "watchlist"; items: ImportRow[]; columns: string[] } {
  if (rows.length < 2) return { kind: "diary", items: [], columns: [] };
  const header = rows[0].map(norm);
  const find = (names: string[]) => header.findIndex((h) => names.includes(h));
  const iTitle = find(COLS.title);
  const iYear = find(COLS.year);
  const iRating = find(COLS.rating);
  const iRewatch = find(COLS.rewatch);
  const iReview = find(COLS.review);
  // Letterboxd: "Date" é quando registrou; "Watched Date" é quando assistiu (preferir)
  const iWatched = header.indexOf("watched date");
  const iDate = iWatched >= 0 ? iWatched : find(COLS.date);
  if (iTitle < 0) return { kind: "diary", items: [], columns: rows[0] };
  const kind = iRating < 0 && iWatched < 0 && iReview < 0 && header.includes("letterboxd uri") ? "watchlist" : "diary";
  const items = rows.slice(1).map((r) => {
    const raw = iRating >= 0 ? parseFloat((r[iRating] ?? "").replace(",", ".")) : NaN;
    const rating = Number.isFinite(raw) && raw > 0 ? Math.max(1, Math.min(10, Math.round(raw <= 5 ? raw * 2 : raw))) : null;
    const y = iYear >= 0 ? parseInt(r[iYear] ?? "", 10) : NaN;
    return {
      title: (r[iTitle] ?? "").trim(),
      year: Number.isFinite(y) ? y : null,
      rating,
      date: iDate >= 0 ? toDate(r[iDate] ?? "") : null,
      rewatch: iRewatch >= 0 ? /^(yes|sim|true|1)$/i.test((r[iRewatch] ?? "").trim()) : false,
      review: iReview >= 0 ? (r[iReview] ?? "").trim() || null : null,
    };
  });
  return { kind, items: items.filter((x) => x.title), columns: rows[0] };
}
