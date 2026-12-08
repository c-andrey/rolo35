"use client";
import { celebrate, type XpGain } from "./xp-toast";
// Momentos: linha do tempo do filme com escudo de spoiler por minuto.
import { useEffect, useState } from "react";
import { MOMENT_KINDS, type Moment } from "@claquete/shared";
import { api, ApiError } from "@/lib/api";
import { Avatar } from "./ui";
import { ReportButton } from "./interactive";

const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

export function Moments({ filmId, runtime, watched, viewerId }: { filmId: number; runtime: number | null; watched: boolean; viewerId: string | null }) {
  const total = runtime ?? 120;
  // quem já viu o filme vê tudo; quem não viu começa com o escudo no minuto 0
  const [upTo, setUpTo] = useState<number>(watched ? total : 0);
  const [data, setData] = useState<{ moments: Moment[]; density: { minute: number; count: number }[] } | null>(null);
  const [minute, setMinute] = useState(0);
  const [kind, setKind] = useState("cena");
  const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const load = (u = upTo) => api<typeof data>(`/films/${filmId}/moments?upTo=${u}`).then(setData);
  useEffect(() => {
    const t = setTimeout(() => load(upTo), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upTo, filmId]);

  const maxD = Math.max(1, ...(data?.density.map((d) => d.count) ?? [1]));

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-mute">
            🛡️ Escudo de spoiler: mostrando momentos até <b className="text-cream">{fmt(upTo)}</b>
            {upTo >= total ? " (filme inteiro)" : ""}
          </p>
          <div className="flex gap-1.5">
            <button className="chip" onClick={() => setUpTo(0)}>Esconder tudo</button>
            <button className="chip" onClick={() => setUpTo(total)}>Já vi</button>
          </div>
        </div>
        {/* curva de reações: onde a comunidade mais marca momentos */}
        <div className="mt-3 flex h-10 items-end gap-px" aria-hidden>
          {Array.from({ length: Math.ceil(total / 5) }, (_, i) => {
            const d = data?.density.find((x) => x.minute === i * 5)?.count ?? 0;
            return <div key={i} className="flex-1 rounded-t-sm" style={{ height: `${Math.max(6, (d / maxD) * 100)}%`, background: i * 5 <= upTo ? "var(--color-amber)" : "var(--color-ink-3)" }} />;
          })}
        </div>
        <input type="range" min={0} max={total} value={upTo} onChange={(e) => setUpTo(Number(e.target.value))} className="w-full accent-amber" aria-label="Até que minuto você assistiu" />
      </div>

      {viewerId && (
        <form
          className="card flex flex-wrap items-end gap-2 p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr(null);
            try {
              celebrate((await api<{ xp?: XpGain }>("/moments", { body: { filmId, minute, kind, body } })).xp);
              setBody("");
              if (upTo < minute) setUpTo(minute);
              else load();
            } catch (e) {
              setErr(e instanceof ApiError ? e.message : "Erro");
            }
          }}
        >
          <label className="text-xs text-mute">
            Minuto
            <input type="number" min={0} max={total + 5} value={minute} onChange={(e) => setMinute(Number(e.target.value))} className="input mt-1 w-20 py-1.5" />
          </label>
          <label className="text-xs text-mute">
            Tipo
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="input mt-1 w-auto py-1.5">
              {MOMENT_KINDS.map((k) => (
                <option key={k.key} value={k.key}>{k.emoji} {k.label}</option>
              ))}
            </select>
          </label>
          <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="O que acontece nesse minuto?" className="input min-w-48 flex-1 py-1.5" />
          <button className="btn btn-primary" disabled={!body.trim()}>Marcar</button>
          {err && <p className="w-full text-sm text-rust">{err}</p>}
        </form>
      )}

      <ol className="relative space-y-3 border-l border-line pl-5">
        {data?.moments.length === 0 && <li className="text-sm text-mute">{upTo === 0 ? "Arraste o escudo para revelar momentos." : "Nenhum momento marcado até aqui."}</li>}
        {data?.moments.map((m) => {
          const k = MOMENT_KINDS.find((x) => x.key === m.kind);
          return (
            <li key={m.id} className="relative">
              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-ink bg-amber" />
              <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
                <span className="font-mono text-amber-2">{fmt(m.minute)}</span>
                <span>{k?.emoji} {k?.label}</span>
                <span className="inline-flex items-center gap-1"><Avatar user={m.user} size={14} /> {m.user.displayName}</span>
                {viewerId && viewerId !== m.user.id && <ReportButton targetType="moment" targetId={m.id} />}
                {viewerId === m.user.id && (
                  <button className="text-dim hover:text-rust" onClick={async () => { await api(`/moments/${m.id}`, { method: "DELETE" }); load(); }}>apagar</button>
                )}
              </div>
              <p className="mt-0.5 text-[15px]">{m.body}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
