"use client";
// Tela de partida dos minijogos. Toda regra fica no servidor (/api/v1/jogos): aqui só mostra o que já foi revelado.
import { useCallback, useEffect, useRef, useState } from "react";
import type { FilmSummary } from "@claquete/shared";
import type { GameKey, GameView } from "@/server/games";
import { api, ApiError } from "@/lib/api";
import { FilmPicker } from "@/components/film-picker";
import { Poster } from "@/components/ui";
import { celebrate, type XpGain } from "@/components/xp-toast";

type Fotograma = Extract<GameView, { stills: string[] }>;
type Elenco = Extract<GameView, { cast: unknown[] }>;
type Filmografia = Extract<GameView, { director: unknown }>;

export function GamePlayer({ game }: { game: GameKey }) {
  const [view, setView] = useState<GameView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = useCallback(async (mode: "daily" | "practice") => {
    setBusy(true);
    setError(null);
    try {
      setView(await api<GameView>(`/jogos/${game}/start`, { body: { mode } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não deu para começar o jogo");
    } finally {
      setBusy(false);
    }
  }, [game]);

  useEffect(() => {
    let alive = true;
    api<GameView>(`/jogos/${game}/start`, { body: { mode: "daily" } })
      .then((v) => alive && setView(v))
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : "Não deu para começar o jogo"));
    return () => {
      alive = false;
    };
  }, [game]);

  const send = async (body: { filmId?: number; text?: string; skip?: boolean }) => {
    if (!view) return null;
    try {
      const r = await api<{ view: GameView; matched: { title: string; year: number; vote: number } | null; xp?: XpGain }>(`/jogos/partida/${view.id}/guess`, { body });
      setView(r.view);
      celebrate(r.xp);
      return r;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Erro ao enviar");
      return null;
    }
  };

  const giveUp = async () => {
    if (!view) return;
    const r = await api<{ view: GameView; xp?: XpGain }>(`/jogos/partida/${view.id}/finish`, { body: {} });
    setView(r.view);
    celebrate(r.xp);
  };

  if (error && !view) return <p className="mt-8 border-y border-rust py-3 text-rust">{error}</p>;
  if (!view) return <p className="label mt-10">Preparando o desafio…</p>;

  return (
    <div className="mt-8">
      <div className="flex items-baseline justify-between border-b border-rule pb-2">
        <p className="kicker">{view.mode === "daily" ? `Desafio do dia · nº ${view.number}` : "Treino livre · não vale XP"}</p>
        {view.status === "playing" && game !== "filmografia" && (
          <p className="label">
            Tentativa {Math.min(view.maxTries, ("guesses" in view ? view.guesses.length : 0) + 1)} de {view.maxTries}
          </p>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-rust">{error}</p>}
      {"stills" in view && <FotogramaView v={view} send={send} />}
      {"cast" in view && <ElencoView v={view} send={send} />}
      {"director" in view && <FilmografiaView v={view} send={send} onTimeUp={giveUp} />}

      {view.status === "playing" ? (
        <div className="mt-8 text-right">
          <button className="text-xs text-mute hover:text-rust" onClick={() => confirm("Desistir e ver a resposta?") && giveUp()}>
            Desistir e ver a resposta
          </button>
        </div>
      ) : (
        <Result view={view} game={game} onPractice={() => start("practice")} busy={busy} />
      )}
    </div>
  );
}

type Send = (b: { filmId?: number; text?: string; skip?: boolean }) => Promise<{ matched: { title: string; year: number; vote: number } | null } | null>;

function GuessBar({ send, disabled }: { send: Send; disabled: boolean }) {
  if (disabled) return null;
  return (
    <div className="mt-5 flex gap-2">
      <div className="flex-1">
        <FilmPicker placeholder="Qual é o filme?" onPick={(f: FilmSummary) => void send({ filmId: f.id })} />
      </div>
      <button className="btn btn-ghost" onClick={() => void send({ skip: true })}>
        Pular
      </button>
    </div>
  );
}

function GuessList({ guesses }: { guesses: { title?: string; year?: number | null; correct: boolean; skipped?: boolean }[] }) {
  if (!guesses.length) return null;
  return (
    <ol className="mt-5 space-y-1">
      {guesses.map((g, i) => (
        <li key={i} className={`flex gap-3 border-b border-line py-1.5 text-sm ${g.correct ? "font-semibold text-teal" : "text-mute"}`}>
          <span className="w-5 text-right tabular-nums">{i + 1}</span>
          <span>{g.skipped ? "pulou" : `${g.title ?? "?"}${g.year ? ` (${g.year})` : ""}`}</span>
          <span className="ml-auto">{g.correct ? "acertou" : "×"}</span>
        </li>
      ))}
    </ol>
  );
}

// Zoom das fotos enquanto o jogo corre: a 1ª aparece bem ampliada num trecho, a última inteira.
const ZOOM = [2.6, 2.1, 1.7, 1.35, 1.12, 1];
function focus(url: string) {
  let h = 0;
  for (const ch of url) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `${25 + (h % 50)}% ${30 + ((h >> 8) % 40)}%`;
}

function FotogramaView({ v, send }: { v: Fotograma; send: Send }) {
  const playing = v.status === "playing";
  const [sel, setSel] = useState(v.stills.length - 1);
  const [prevLen, setPrevLen] = useState(v.stills.length);
  if (v.stills.length !== prevLen) {
    setPrevLen(v.stills.length);
    setSel(v.stills.length - 1);
  }
  return (
    <div className="mt-5">
      <div className="aspect-video w-full overflow-hidden bg-ink-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={v.stills[sel]}
          alt={`Foto ${sel + 1}`}
          className="h-full w-full object-cover transition-transform duration-500"
          style={playing ? { transform: `scale(${ZOOM[sel]})`, transformOrigin: focus(v.stills[sel]) } : undefined}
        />
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1.5">
        {Array.from({ length: v.maxTries }, (_, i) => (
          <button
            key={i}
            disabled={i >= v.stills.length}
            onClick={() => setSel(i)}
            className={`aspect-video overflow-hidden border text-xs ${i === sel ? "border-amber-2" : "border-line"} ${i >= v.stills.length ? "bg-ink-3 text-dim" : ""}`}
          >
            {i < v.stills.length ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={v.stills[i]}
                alt=""
                className="h-full w-full object-cover"
                style={playing ? { transform: `scale(${ZOOM[i]})`, transformOrigin: focus(v.stills[i]) } : undefined}
              />
            ) : (
              i + 1
            )}
          </button>
        ))}
      </div>
      <GuessBar send={send} disabled={v.status !== "playing"} />
      <GuessList guesses={v.guesses} />
    </div>
  );
}

function ElencoView({ v, send }: { v: Elenco; send: Send }) {
  return (
    <div className="mt-5">
      <ul>
        {v.cast.map((c) => (
          <li key={c.position} className="flex items-center gap-3 border-b border-line py-2.5">
            <span className="w-10 font-sans text-2xl font-extrabold tabular-nums text-amber-2" style={{ fontStretch: "75%" }}>{c.position}º</span>
            {c.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.photoUrl} alt="" className="h-14 w-10 bg-ink-3 object-cover" />
            ) : (
              <span className="h-14 w-10 bg-ink-3" />
            )}
            <span className="min-w-0">
              <span className="font-display block text-lg leading-tight">{c.name}</span>
              {c.character && <span className="block truncate text-xs text-mute">como {c.character}</span>}
            </span>
          </li>
        ))}
      </ul>
      {v.status === "playing" && <p className="label mt-3">{v.year ? `Dica: lançado em ${v.year}` : "Cada erro revela o próximo nome do elenco"}</p>}
      <GuessBar send={send} disabled={v.status !== "playing"} />
      <GuessList guesses={v.guesses} />
    </div>
  );
}

function FilmografiaView({ v, send, onTimeUp }: { v: Filmografia; send: Send; onTimeUp: () => void }) {
  const [left, setLeft] = useState(v.timeLeft);
  const [text, setText] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const ended = useRef(false);
  const initialLeft = useRef(v.timeLeft);

  useEffect(() => {
    if (v.status !== "playing") return;
    const deadline = { current: Date.now() + initialLeft.current * 1000 };
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !ended.current) {
        ended.current = true;
        onTimeUp();
      }
    }, 250);
    return () => clearInterval(t);
  }, [v.status, onTimeUp]);

  const submit = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    const r = await send({ text: t });
    setFlash(r?.matched ? `✓ ${r.matched.title}` : `× ${t}`);
    input.current?.focus();
  };

  const playing = v.status === "playing";
  return (
    <div className="mt-5">
      <div className="flex items-center gap-4">
        {v.director.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.director.photoUrl} alt="" className="h-24 w-16 bg-ink-3 object-cover" />
        )}
        <div className="flex-1">
          <p className="label">Diretor</p>
          <p className="font-display text-3xl leading-tight">{v.director.name}</p>
          <p className="text-sm text-mute">{v.total} filmes na conta · {v.winAt} acertos para vencer</p>
        </div>
        {playing && (
          <div className={`text-right ${left <= 15 ? "text-rust" : ""}`}>
            <p className="font-display text-5xl tabular-nums leading-none">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </p>
            <p className="label">restantes</p>
          </div>
        )}
      </div>
      {playing && (
        <form
          className="mt-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <input ref={input} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Nome de um filme dele…" className="input flex-1" />
          <button className="btn btn-primary">Enviar</button>
        </form>
      )}
      {playing && flash && <p className={`mt-2 text-sm ${flash.startsWith("✓") ? "text-teal" : "text-mute"}`}>{flash}</p>}
      <div className="mt-5 flex items-baseline justify-between border-b border-rule pb-1">
        <p className="label !text-cream">Lembrou {v.found.length} de {v.total}</p>
        {v.misses > 0 && <p className="text-xs text-mute">{v.misses} sem acerto</p>}
      </div>
      {v.answer ? (
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="label text-left">
              <th className="py-1 font-bold">Ano</th>
              <th className="py-1 font-bold">Filme</th>
              <th className="py-1 text-right font-bold">Nota</th>
            </tr>
          </thead>
          <tbody>
            {v.answer.map((f) => (
              <tr key={f.id} className={`border-b border-line ${f.found ? "" : "text-mute"}`}>
                <td className="py-1.5 tabular-nums">{f.year}</td>
                <td className={`py-1.5 ${f.found ? "font-display text-base text-cream" : ""}`}>
                  {f.found ? "✓ " : ""}
                  {f.title}
                </td>
                <td className="py-1.5 text-right tabular-nums">{f.vote.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul className="mt-2">
          {v.found.map((f) => (
            <li key={f.id} className="flex justify-between border-b border-line py-1.5 text-sm">
              <span className="font-display text-base">{f.title}</span>
              <span className="tabular-nums text-mute">
                {f.year} · nota {f.vote.toFixed(1)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {v.answer && <p className="mt-2 text-xs text-mute">Nota média dos usuários do TMDB (0 a 10).</p>}
    </div>
  );
}

function shareText(v: GameView, game: GameKey) {
  const head = `Rolo 35 · ${game === "fotograma" ? "Fotograma" : game === "elenco" ? "Elenco" : "Filmografia"}${v.number ? ` nº ${v.number}` : ""}`;
  if ("director" in v) return `${head}\n${v.director.name}: lembrei ${v.found.length} de ${v.total} filmes`;
  const marks = v.guesses.map((g) => (g.correct ? "✓" : g.skipped ? "–" : "✕")).join(" ");
  return `${head}\n${v.status === "won" ? `${v.score}/${v.maxTries}` : `X/${v.maxTries}`}  ${marks}`;
}

function Result({ view, game, onPractice, busy }: { view: GameView; game: GameKey; onPractice: () => void; busy: boolean }) {
  const [copied, setCopied] = useState(false);
  const answer = "answer" in view && view.answer && !Array.isArray(view.answer) ? view.answer : null;
  return (
    <section className="mt-8 border-t-[3px] border-rule pt-5">
      <p className="kicker">{view.status === "won" ? "Acertou" : game === "filmografia" ? "Fim do tempo" : "Não foi dessa vez"}</p>
      {answer && (
        <div className="mt-3 flex items-center gap-4">
          <div className="w-20">
            <Poster film={answer} />
          </div>
          <div>
            <p className="font-display text-3xl leading-tight">{answer.title}</p>
            <p className="text-mute">{answer.year}</p>
          </div>
        </div>
      )}
      <pre className="mt-4 whitespace-pre-wrap bg-ink-2 p-3 font-sans text-sm">{shareText(view, game)}</pre>
      <div className="mt-4 flex flex-wrap gap-2">
        {view.mode === "daily" && (
          <button
            className="btn btn-primary"
            onClick={async () => {
              const text = `${shareText(view, game)}\n${location.origin}/jogos/${game}`;
              if (navigator.share) await navigator.share({ text }).catch(() => {});
              else {
                await navigator.clipboard.writeText(text);
                setCopied(true);
              }
            }}
          >
            {copied ? "Copiado" : "Compartilhar resultado"}
          </button>
        )}
        <button className="btn btn-ghost" disabled={busy} onClick={onPractice}>
          {busy ? "Sorteando…" : "Treinar outro (sem XP)"}
        </button>
      </div>
    </section>
  );
}
