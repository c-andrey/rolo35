"use client";
import { useEffect, useState } from "react";
import type { FilmSummary } from "@claquete/shared";
import { api } from "@/lib/api";
import { Poster } from "./ui";

/** Busca de filmes com autocomplete; chama onPick ao escolher. */
export function FilmPicker({ onPick, placeholder = "Buscar filme para adicionar…" }: { onPick: (f: FilmSummary) => void; placeholder?: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<FilmSummary[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      const r = await api<{ results: FilmSummary[] }>(`/films/search?q=${encodeURIComponent(q)}`);
      setResults(r.results.slice(0, 8));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  const shown = q.trim().length >= 2 ? results : [];
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="input" />
      {shown.length > 0 && (
        <ul className="card absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto p-1 shadow-2xl">
          {shown.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-ink-3"
                onClick={() => {
                  onPick(f);
                  setQ("");
                  setResults([]);
                }}
              >
                <Poster film={f} size="sm" link={false} className="!w-9" />
                <span>{f.title} <span className="text-xs text-mute">{f.year}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
