"use client";
import { useState } from "react";
import type { FilmSummary } from "@claquete/shared";
import { api } from "@/lib/api";
import { FilmPicker } from "@/components/film-picker";
import { Poster } from "@/components/ui";

export function ListEditor({ listId, ranked, initial }: { listId: number; ranked: boolean; initial: FilmSummary[] }) {
  const [items, setItems] = useState(initial);
  const save = (next: FilmSummary[]) => {
    setItems(next);
    api(`/lists/${listId}/items`, { method: "PUT", body: { filmIds: next.map((f) => f.id) } });
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  };
  return (
    <div className="space-y-4">
      <FilmPicker
        onPick={async (f) => {
          if (items.some((x) => x.id === f.id)) return;
          await api(`/lists/${listId}/items`, { body: { filmId: f.id } });
          setItems([...items, f]);
        }}
      />
      <ol className="space-y-2">
        {items.map((f, i) => (
          <li key={f.id} className="card flex items-center gap-3 p-2">
            {ranked && <span className="font-display w-8 text-center text-xl text-amber">{i + 1}</span>}
            <Poster film={f} size="sm" className="!w-10" />
            <span className="flex-1">{f.title} <span className="text-xs text-mute">{f.year}</span></span>
            <button className="px-2 text-mute hover:text-cream" onClick={() => move(i, -1)} aria-label="Subir">↑</button>
            <button className="px-2 text-mute hover:text-cream" onClick={() => move(i, 1)} aria-label="Descer">↓</button>
            <button
              className="px-2 text-mute hover:text-rust"
              aria-label="Remover"
              onClick={async () => {
                await api(`/lists/${listId}/items/${f.id}`, { method: "DELETE" });
                setItems(items.filter((x) => x.id !== f.id));
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
