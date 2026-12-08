"use client";
import { celebrate, type XpGain } from "./xp-toast";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DIMENSIONS, MOODS_AFTER, MOODS_BEFORE, VENUES, type FilmSummary } from "@claquete/shared";
import { api, ApiError } from "@/lib/api";
import { Poster } from "./ui";

/** Estrelas com meia estrela (1–10). Clicar na mesma nota limpa. */
export function StarInput({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex" onMouseLeave={() => setHover(null)} role="radiogroup" aria-label="Nota">
        {[1, 2, 3, 4, 5].map((s) => (
          <span key={s} className="relative h-9 w-9 select-none text-[34px] leading-9">
            <span className="text-ink-3">★</span>
            <span className="absolute inset-0 overflow-hidden text-amber" style={{ width: shown >= s * 2 ? "100%" : shown === s * 2 - 1 ? "50%" : "0%" }}>
              ★
            </span>
            {[s * 2 - 1, s * 2].map((v, i) => (
              <button
                key={v}
                type="button"
                aria-label={`${v / 2} estrelas`}
                className={`absolute top-0 h-full w-1/2 ${i ? "right-0" : "left-0"}`}
                onMouseEnter={() => setHover(v)}
                onClick={() => onChange(value === v ? null : v)}
              />
            ))}
          </span>
        ))}
      </div>
      <span className="w-10 text-sm tabular-nums text-mute">{shown ? (shown / 2).toFixed(1).replace(".0", "") : "—"}</span>
    </div>
  );
}

function today() {
  return new Date().toLocaleDateString("en-CA");
}

export function LogButton({ film, runtime, label = "Registrar", className = "btn btn-primary" }: { film: FilmSummary; runtime?: number | null; label?: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} className="m-auto w-[min(640px,calc(100vw-1.5rem))] rounded-2xl border border-line bg-ink-2 p-0 text-cream backdrop:bg-black/70 backdrop:backdrop-blur-sm">
        <LogForm film={film} runtime={runtime} onDone={() => ref.current?.close()} />
      </dialog>
    </>
  );
}

function LogForm({ film, onDone }: { film: FilmSummary; runtime?: number | null; onDone: () => void }) {
  const router = useRouter();
  const [rating, setRating] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [date, setDate] = useState(today());
  const [review, setReview] = useState("");
  const [spoilers, setSpoilers] = useState(false);
  const [rewatch, setRewatch] = useState<boolean | undefined>(undefined);
  const [moodBefore, setMoodBefore] = useState<string | null>(null);
  const [moodAfter, setMoodAfter] = useState<string | null>(null);
  const [venue, setVenue] = useState<string | null>(null);
  const [dims, setDims] = useState<Record<string, number>>({});
  const [more, setMore] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      const res = await api<{ xp?: XpGain }>("/logs", {
        body: { filmId: film.id, watchedOn: date, rating, liked, review: review.trim() || null, spoilers, rewatch, moodBefore, moodAfter, venue, dims },
      });
      onDone();
      celebrate(res.xp);
      router.refresh();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro ao salvar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-h-[90vh] overflow-y-auto">
      <div className="flex items-start gap-4 border-b border-line p-5">
        <div className="w-16 shrink-0">
          <Poster film={film} link={false} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="label">Registrar sessão</p>
          <h2 className="font-display text-2xl leading-tight">
            {film.title} <span className="text-mute">{film.year}</span>
          </h2>
        </div>
        <button onClick={onDone} className="text-2xl text-mute hover:text-cream" aria-label="Fechar">
          ×
        </button>
      </div>

      <div className="space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StarInput value={rating} onChange={setRating} />
          <button type="button" onClick={() => setLiked(!liked)} className={`chip ${liked ? "!border-rust !text-rust" : ""}`}>
            {liked ? "♥ Amei" : "♡ Amei"}
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm text-mute">
            Assisti em
            <input type="date" className="input w-auto py-1" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm text-mute">
            <input type="checkbox" checked={!!rewatch} onChange={(e) => setRewatch(e.target.checked)} className="accent-amber" /> Já tinha visto
          </label>
        </div>

        <div>
          <p className="label mb-2">Como você chegou?</p>
          <div className="flex flex-wrap gap-1.5">
            {MOODS_BEFORE.map((m) => (
              <button key={m.key} type="button" className="chip" data-on={moodBefore === m.key} onClick={() => setMoodBefore(moodBefore === m.key ? null : m.key)}>
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="label mb-2">Como o filme te deixou?</p>
          <div className="flex flex-wrap gap-1.5">
            {MOODS_AFTER.map((m) => (
              <button key={m.key} type="button" className="chip" data-on={moodAfter === m.key} onClick={() => setMoodAfter(moodAfter === m.key ? null : m.key)}>
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>

        <textarea className="input min-h-28" placeholder="Escreva uma resenha (opcional)…" value={review} maxLength={10000} onChange={(e) => setReview(e.target.value)} />
        {review && (
          <label className="flex items-center gap-2 text-sm text-mute">
            <input type="checkbox" checked={spoilers} onChange={(e) => setSpoilers(e.target.checked)} className="accent-amber" /> Contém spoilers <span className="text-dim">(se esquecer, uma IA confere e esconde pra você)</span>
          </label>
        )}

        <button type="button" className="text-sm font-semibold text-amber-2" onClick={() => setMore(!more)}>
          {more ? "− menos detalhes" : "+ notas por aspecto e onde assistiu"}
        </button>
        {more && (
          <div className="space-y-4 rounded-xl border border-line p-4">
            <div>
              <p className="label mb-2">Notas por aspecto</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {DIMENSIONS.map((d) => (
                  <div key={d.key} className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-mute">{d.label}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          type="button"
                          aria-label={`${d.label} ${v}`}
                          onClick={() => setDims((s) => (s[d.key] === v ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== d.key)) : { ...s, [d.key]: v }))}
                          className={`h-5 w-5 rounded-full border ${(dims[d.key] ?? 0) >= v ? "border-amber bg-amber" : "border-line"}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="label mb-2">Onde assistiu</p>
              <div className="flex flex-wrap gap-1.5">
                {VENUES.map((v) => (
                  <button key={v.key} type="button" className="chip" data-on={venue === v.key} onClick={() => setVenue(venue === v.key ? null : v.key)}>
                    {v.emoji} {v.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {err && <p className="rounded-lg bg-rust/15 px-3 py-2 text-sm text-rust">{err}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button className="btn btn-ghost" onClick={onDone}>
          Cancelar
        </button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>
          {busy ? "Salvando…" : "Salvar no diário"}
        </button>
      </div>
    </div>
  );
}
