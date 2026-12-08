"use client";
import Link from "next/link";
import { useState } from "react";
import { MOODS_BEFORE, type FilmSummary } from "@claquete/shared";
import { api } from "@/lib/api";
import { Poster, SectionTitle } from "@/components/ui";

type Result = { fromWatchlist: { film: FilmSummary; runtime: number | null; why: string }[]; discovered: { film: FilmSummary; why: string }[] };

const TIMES = [[90, "1h30"], [120, "2h"], [150, "2h30"], [0, "Sem pressa"]] as const;
const COMPANY = [["sozinho", "🙋 Sozinho"], ["casal", "💑 A dois"], ["amigos", "🍕 Amigos"], ["familia", "👨‍👩‍👧 Família"]] as const;

export function TonightPicker({ hasProviders }: { hasProviders: boolean }) {
  const [mood, setMood] = useState<string | null>(null);
  const [max, setMax] = useState<number>(0);
  const [company, setCompany] = useState<string>("sozinho");
  const [mine, setMine] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    const q = new URLSearchParams({ company, ...(mood ? { mood } : {}), ...(max ? { max: String(max) } : {}), ...(mine ? { mine: "1" } : {}) });
    setRes(await api<Result>(`/tonight?${q}`));
    setBusy(false);
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="card space-y-5 p-5">
        <div>
          <p className="label mb-2">Como você está?</p>
          <div className="flex flex-wrap gap-2">
            {MOODS_BEFORE.map((m) => (
              <button key={m.key} className="chip px-4 py-2 text-sm" data-on={mood === m.key} onClick={() => setMood(mood === m.key ? null : m.key)}>{m.emoji} {m.label}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-8">
          <div>
            <p className="label mb-2">Tempo disponível</p>
            <div className="flex flex-wrap gap-2">{TIMES.map(([v, l]) => <button key={v} className="chip" data-on={max === v} onClick={() => setMax(v)}>{l}</button>)}</div>
          </div>
          <div>
            <p className="label mb-2">Com quem</p>
            <div className="flex flex-wrap gap-2">{COMPANY.map(([v, l]) => <button key={v} className="chip" data-on={company === v} onClick={() => setCompany(v)}>{l}</button>)}</div>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-mute">
          <input type="checkbox" checked={mine} disabled={!hasProviders} onChange={(e) => setMine(e.target.checked)} className="accent-amber" />
          Só o que está nos meus streamings
          {!hasProviders && <Link href="/config" className="text-amber-2">(escolha seus streamings)</Link>}
        </label>
        <button className="btn btn-primary px-6 py-3" onClick={go} disabled={busy}>{busy ? "Procurando…" : "🎬 Sugerir filmes"}</button>
      </div>

      {res && (
        <>
          <section>
            <SectionTitle>Da sua watchlist</SectionTitle>
            {res.fromWatchlist.length ? <Grid items={res.fromWatchlist} /> : <p className="text-sm text-mute">Nada da watchlist combina com esse momento. Veja as descobertas abaixo.</p>}
          </section>
          <section>
            <SectionTitle>Descobertas</SectionTitle>
            {res.discovered.length ? <Grid items={res.discovered} /> : <p className="text-sm text-mute">Nada encontrado com esses filtros.</p>}
          </section>
        </>
      )}
    </div>
  );
}

function Grid({ items }: { items: { film: FilmSummary; why: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {items.map((i) => (
        <div key={i.film.id}>
          <Poster film={i.film} />
          <p className="mt-1.5 text-xs leading-snug text-mute">{i.why}</p>
        </div>
      ))}
    </div>
  );
}
