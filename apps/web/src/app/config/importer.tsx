"use client";
import { useState } from "react";
import { parseCsv, readImport, type ImportRow } from "@claquete/shared";
import { api, ApiError } from "@/lib/api";

type Result = { imported: number; skipped: number; notFound: string[] };

export function Importer() {
  const [parsed, setParsed] = useState<{ kind: "diary" | "watchlist"; items: ImportRow[]; file: string } | null>(null);
  const [progress, setProgress] = useState<{ done: number; res: Result } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(f: File) {
    setErr(null);
    setProgress(null);
    const { kind, items } = readImport(parseCsv(await f.text()));
    if (!items.length) return setErr("Não encontrei uma coluna de título (Name/Título) neste arquivo.");
    setParsed({ kind: /watchlist/i.test(f.name) ? "watchlist" : kind, items, file: f.name });
  }

  async function run() {
    if (!parsed) return;
    setBusy(true);
    const res: Result = { imported: 0, skipped: 0, notFound: [] };
    try {
      for (let i = 0; i < parsed.items.length; i += 50) {
        const r = await api<Result>("/import", { body: { kind: parsed.kind, rows: parsed.items.slice(i, i + 50) } });
        res.imported += r.imported;
        res.skipped += r.skipped;
        res.notFound.push(...r.notFound);
        setProgress({ done: Math.min(i + 50, parsed.items.length), res: { ...res } });
      }
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro na importação");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">
        Traga seu histórico de outro app. Aceita os CSVs exportados pelo Letterboxd (<code>diary.csv</code>, <code>watched.csv</code>, <code>ratings.csv</code>, <code>watchlist.csv</code>) e planilhas com colunas de título, ano, nota e data.
      </p>
      <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} className="text-sm text-mute file:mr-3 file:rounded-full file:border-0 file:bg-ink-3 file:px-4 file:py-2 file:text-cream" />
      {parsed && (
        <div className="space-y-2 rounded-xl border border-line p-3 text-sm">
          <p>
            <b>{parsed.file}</b>: {parsed.items.length} filmes →{" "}
            <select value={parsed.kind} onChange={(e) => setParsed({ ...parsed, kind: e.target.value as "diary" | "watchlist" })} className="input inline w-auto py-1">
              <option value="diary">diário</option>
              <option value="watchlist">watchlist</option>
            </select>
          </p>
          <button className="btn btn-primary" disabled={busy} onClick={run}>{busy ? "Importando…" : "Importar"}</button>
          {progress && (
            <div className="space-y-1">
              <div className="h-1.5 rounded bg-ink-3"><div className="h-full rounded bg-amber" style={{ width: `${(progress.done / parsed.items.length) * 100}%` }} /></div>
              <p className="text-mute">
                {progress.done}/{parsed.items.length} · {progress.res.imported} importados · {progress.res.skipped} já existiam · {progress.res.notFound.length} não encontrados
              </p>
              {!busy && progress.res.notFound.length > 0 && (
                <details className="text-xs text-dim"><summary>ver não encontrados</summary>{progress.res.notFound.join(" · ")}</details>
              )}
            </div>
          )}
        </div>
      )}
      {err && <p className="text-sm text-rust">{err}</p>}
    </div>
  );
}
