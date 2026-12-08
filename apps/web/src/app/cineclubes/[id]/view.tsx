"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FilmSummary, UserPublic } from "@claquete/shared";
import { api, ApiError } from "@/lib/api";
import { Avatar, Poster, SectionTitle } from "@/components/ui";
import { FilmPicker } from "@/components/film-picker";

type Session = {
  id: number;
  title: string;
  scheduledFor: string | null;
  status: string;
  winner: FilmSummary | null;
  options: { film: FilmSummary; votes: number; mine: boolean; voters: string[] }[];
};
type Club = {
  id: number;
  name: string;
  description: string | null;
  inviteCode: string;
  myRole: string;
  members: (UserPublic & { role: string })[];
  sessions: Session[];
  suggestions: { film: FilmSummary; wanted: number; who: string[] }[];
};

export function ClubView({ club }: { club: Club }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("");
  const [copied, setCopied] = useState(false);
  const act = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro");
    }
  };
  const open = club.sessions.find((s) => s.status === "voting");
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-amber">Cineclube</p>
          <h1 className="font-display text-4xl">{club.name}</h1>
          <div className="mt-3 flex -space-x-2">{club.members.map((m) => <span key={m.id} title={m.displayName} className="rounded-full ring-2 ring-ink"><Avatar user={m} size={30} /></span>)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="chip" onClick={() => { navigator.clipboard?.writeText(club.inviteCode); setCopied(true); }}>
            Convite: <b className="font-mono text-cream">{club.inviteCode}</b> {copied ? "✓ copiado" : "⧉"}
          </button>
          <button className="text-xs text-dim hover:text-rust" onClick={() => confirm("Sair do cineclube?") && act(async () => { await api(`/clubs/${club.id}/leave`, { body: {} }); router.push("/cineclubes"); })}>sair</button>
        </div>
      </header>
      {err && <p className="rounded-lg bg-rust/15 px-3 py-2 text-sm text-rust">{err}</p>}

      {!open && (
        <form
          className="card flex flex-wrap items-end gap-3 p-4"
          onSubmit={(e) => { e.preventDefault(); act(() => api(`/clubs/${club.id}/sessions`, { body: { title, scheduledFor: when ? new Date(when).toISOString() : null } })); setTitle(""); }}
        >
          <label className="flex-1 text-xs text-mute">Nova sessão<input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} placeholder="Ex.: Sessão de sexta" className="input mt-1" /></label>
          <label className="text-xs text-mute">Quando<input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="input mt-1" /></label>
          <button className="btn btn-primary">Abrir votação</button>
        </form>
      )}

      {club.sessions.map((s) => (
        <section key={s.id} className={`card p-5 ${s.status === "voting" ? "border-amber/50" : ""}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl">{s.title}</h2>
              <p className="text-xs text-mute">
                {s.scheduledFor ? new Date(s.scheduledFor).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "sem data"} ·{" "}
                {s.status === "voting" ? "votação aberta" : s.status === "decided" ? "filme escolhido" : "sessão realizada"}
              </p>
            </div>
            {s.status === "voting" && s.options.length > 0 && <button className="btn btn-primary" onClick={() => act(() => api(`/club-sessions/${s.id}/close`, { body: {} }))}>Encerrar votação</button>}
            {s.status === "decided" && <button className="btn btn-ghost" onClick={() => act(() => api(`/club-sessions/${s.id}/done`, { body: {} }))}>Marcar como vista</button>}
          </div>
          {s.winner && (
            <div className="mt-4 flex items-center gap-4 rounded-xl bg-amber/10 p-3">
              <Poster film={s.winner} size="sm" />
              <div><p className="label">O escolhido</p><p className="font-display text-xl">{s.winner.title}</p></div>
            </div>
          )}
          {s.status === "voting" && (
            <>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
                {s.options.map((o) => (
                  <div key={o.film.id}>
                    <Poster film={o.film} />
                    <button className={`btn mt-2 w-full px-2 py-1 text-xs ${o.mine ? "btn-primary" : "btn-ghost"}`} onClick={() => act(() => api(`/club-sessions/${s.id}/vote`, { body: { filmId: o.film.id, on: !o.mine } }))}>
                      {o.mine ? "✓ " : ""}{o.votes} {o.votes === 1 ? "voto" : "votos"}
                    </button>
                    {o.voters.length > 0 && <p className="mt-1 truncate text-[10px] text-dim">{o.voters.map((v) => "@" + v).join(" ")}</p>}
                  </div>
                ))}
              </div>
              <div className="mt-4 max-w-md"><FilmPicker placeholder="Propor um filme…" onPick={(f) => act(() => api(`/club-sessions/${s.id}/propose`, { body: { filmId: f.id } }))} /></div>
              <p className="mt-2 text-xs text-dim">Votação por aprovação: vote em quantos quiser. Vence o mais votado.</p>
            </>
          )}
        </section>
      ))}

      {club.suggestions.length > 0 && (
        <section>
          <SectionTitle>Sugestões do grupo (watchlists em comum, ninguém viu)</SectionTitle>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
            {club.suggestions.map((s) => (
              <div key={s.film.id}>
                <Poster film={s.film} />
                <p className="mt-1 text-[11px] text-mute">{s.wanted} querem ver</p>
                {open && <button className="mt-1 text-xs text-amber-2 hover:underline" onClick={() => act(() => api(`/club-sessions/${open.id}/propose`, { body: { filmId: s.film.id } }))}>+ propor</button>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
