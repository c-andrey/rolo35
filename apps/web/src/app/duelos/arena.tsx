"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FilmSummary } from "@claquete/shared";
import { api } from "@/lib/api";
import { Poster } from "@/components/ui";

type Pair = { a: FilmSummary; b: FilmSummary; totalDuels: number; poolSize: number } | null;

export function DuelArena({ handle }: { handle: string }) {
  const [pair, setPair] = useState<Pair | undefined>(undefined);
  const [picked, setPicked] = useState<number | null>(null);
  const [session, setSession] = useState(0);
  const next = useCallback(async () => {
    setPicked(null);
    setPair((await api<{ pair: Pair }>("/duels/next")).pair);
  }, []);
  useEffect(() => {
    let alive = true;
    api<{ pair: Pair }>("/duels/next").then((r) => alive && setPair(r.pair));
    return () => {
      alive = false;
    };
  }, []);

  const choose = useCallback(
    async (winner: FilmSummary, loser: FilmSummary) => {
      if (picked) return;
      setPicked(winner.id);
      await api("/duels", { body: { winnerId: winner.id, loserId: loser.id } });
      setSession((s) => s + 1);
      setTimeout(next, 350);
    },
    [picked, next],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pair) return;
      if (e.key === "ArrowLeft") choose(pair.a, pair.b);
      if (e.key === "ArrowRight") choose(pair.b, pair.a);
      if (e.key === " ") { e.preventDefault(); next(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pair, choose, next]);

  if (pair === undefined) return <p className="mt-16 text-mute">Preparando o ringue…</p>;
  if (pair === null)
    return (
      <div className="card mx-auto mt-12 max-w-md p-8">
        <p className="font-display text-5xl text-amber-2">×</p>
        <p className="mt-3">Você precisa de pelo menos 2 filmes no diário para duelar.</p>
        <Link href="/busca" className="btn btn-primary mt-5">Registrar filmes</Link>
      </div>
    );
  const card = (f: FilmSummary, other: FilmSummary) => (
    <button
      onClick={() => choose(f, other)}
      className={`group relative w-full transition duration-300 ${picked === f.id ? "scale-105" : picked ? "scale-95 opacity-30" : "hover:-translate-y-1"}`}
    >
      <Poster film={f} link={false} className={`!w-full ${picked === f.id ? "ring-4 ring-amber" : "group-hover:ring-2 group-hover:ring-amber/70"}`} />
      <p className="font-display mt-3 text-lg leading-tight">{f.title}</p>
      <p className="text-sm text-mute">{f.year}</p>
    </button>
  );
  return (
    <div className="mt-10">
      <div className="mx-auto grid max-w-2xl grid-cols-[minmax(0,260px)_auto_minmax(0,260px)] items-center justify-center gap-4 sm:gap-8">
        {card(pair.a, pair.b)}
        <span className="font-display text-3xl italic text-amber">vs</span>
        {card(pair.b, pair.a)}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm text-mute">
        <button onClick={next} className="btn btn-ghost">Não sei dizer · pular</button>
        <span>{session} nesta sessão · {pair.totalDuels + (picked ? 1 : 0)} no total</span>
        <Link href={`/u/${handle}/ranking`} className="text-amber-2 hover:underline">Ver meu ranking →</Link>
      </div>
      <p className="mt-4 hidden text-xs text-dim sm:block">Atalhos: ← e → escolhem, espaço pula.</p>
    </div>
  );
}
