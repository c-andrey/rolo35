"use client";
// Pequenas peças interativas reaproveitadas pelas páginas (todas falam com /api/v1).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api, ApiError } from "@/lib/api";

export function Spoiler({ children, by, reason }: { children: React.ReactNode; by?: "author" | "ai" | "community" | "pending" | null; reason?: string | null }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  const label =
    by === "ai" ? `a análise automática encontrou${reason ? `: ${reason.replace(/\.$/, "").toLowerCase()}` : " spoiler"}`
    : by === "community" ? "leitores avisaram que esta resenha conta a trama"
    : by === "pending" ? "checando se esta resenha tem spoiler…"
    : "o autor avisou que esta resenha conta a trama";
  const pending = by === "pending";
  return (
    <button
      onClick={() => setOpen(true)}
      className={`mt-2 flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-y px-0 py-2 text-left text-sm ${pending ? "border-line text-mute" : "border-rust text-rust"}`}
    >
      <span>
        <b className="label !text-current">{pending ? "Aguarde" : "Spoiler"}</b> · {label}
      </span>
      <span className="whitespace-nowrap font-semibold underline-offset-2 hover:underline">Ler mesmo assim</span>
    </button>
  );
}

export function LikeButton({ logId, liked, likes, canLike }: { logId: number; liked: boolean; likes: number; canLike: boolean }) {
  const [s, setS] = useState({ liked, likes });
  return (
    <button
      disabled={!canLike}
      title={canLike ? undefined : "Entre para curtir"}
      onClick={async () => {
        const on = !s.liked;
        setS({ liked: on, likes: s.likes + (on ? 1 : -1) });
        try {
          setS(await api(`/logs/${logId}/like`, { body: { on } }));
        } catch {
          setS(s);
        }
      }}
      className={`inline-flex items-center gap-1 text-xs ${s.liked ? "text-rust" : "text-mute hover:text-cream"}`}
    >
      {s.liked ? "♥" : "♡"} {s.likes}
    </button>
  );
}

export function FollowButton({ handle, following }: { handle: string; following: boolean }) {
  const [on, setOn] = useState(following);
  const router = useRouter();
  return (
    <button
      className={`btn ${on ? "btn-ghost btn-on" : "btn-primary"}`}
      onClick={async () => {
        const next = !on;
        setOn(next);
        try {
          await api(`/users/${handle}/follow`, { body: { on: next } });
          router.refresh();
        } catch {
          setOn(!next);
        }
      }}
    >
      {on ? "Seguindo" : "Seguir"}
    </button>
  );
}

export function WatchlistButton({ filmId, initial }: { filmId: number; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      className={`btn btn-ghost ${on ? "btn-on" : ""}`}
      onClick={() =>
        start(async () => {
          const next = !on;
          setOn(next);
          try {
            await api(`/watchlist/${filmId}`, { method: "PUT", body: { on: next } });
            router.refresh();
          } catch {
            setOn(!next);
          }
        })
      }
    >
      {on ? "✓ Na watchlist" : "+ Watchlist"}
    </button>
  );
}

/** Botão de denúncia (moderação → painel admin). */
export function ReportButton({ targetType, targetId }: { targetType: "log" | "comment" | "moment" | "list" | "user"; targetId: string | number }) {
  const [state, setState] = useState<"idle" | "sent">("idle");
  if (state === "sent") return <span className="text-xs text-dim">denunciado</span>;
  return (
    <button
      className="text-xs text-mute hover:text-rust"
      onClick={async () => {
        const reason = window.prompt("O que há de errado com este conteúdo?");
        if (!reason || reason.trim().length < 3) return;
        try {
          await api("/reports", { body: { targetType, targetId: String(targetId), reason } });
          setState("sent");
        } catch (e) {
          alert(e instanceof ApiError ? e.message : "Erro ao enviar");
        }
      }}
    >
      Denunciar
    </button>
  );
}

/** Leitor avisa "tem spoiler". Com 3 avisos de pessoas diferentes a resenha fica escondida até a moderação decidir. */
export function SpoilerFlagButton({ logId }: { logId: number }) {
  const [state, setState] = useState<"idle" | "sent" | "hidden">("idle");
  const router = useRouter();
  if (state !== "idle")
    return <span className="text-xs text-dim">{state === "hidden" ? "escondida, valeu!" : "aviso enviado"}</span>;
  return (
    <button
      className="text-xs text-mute hover:text-rust"
      title="Avise se esta resenha revela a trama. Com 3 avisos ela fica escondida para os outros."
      onClick={async () => {
        if (!window.confirm("Esta resenha conta algo que estraga o filme (final, reviravolta, quem morre)?")) return;
        try {
          const r = await api<{ hidden: boolean }>(`/logs/${logId}/spoiler-flag`, { body: {} });
          setState(r.hidden ? "hidden" : "sent");
          if (r.hidden) router.refresh();
        } catch (e) {
          alert(e instanceof ApiError ? e.message : "Erro ao enviar");
        }
      }}
    >
      Tem spoiler?
    </button>
  );
}

/** Para o autor: a IA escondeu a resenha como spoiler — pedir revisão manda para a moderação. */
export function SpoilerAppeal({ logId, reason, by = "ai" }: { logId: number; reason: string | null; by?: "ai" | "community" }) {
  const [sent, setSent] = useState(false);
  return (
    <div className="mb-4 border-y border-rust py-3 text-sm">
      <p className="text-cream">
        {by === "community" ? "Alguns leitores avisaram que sua resenha tem spoiler" : `A análise automática marcou sua resenha como spoiler${reason ? ` (${reason.replace(/\.$/, "")})` : ""}`}.
      </p>
      <p className="mt-1 text-mute">Ela continua publicada, mas aparece escondida atrás do “toque para ler” para os outros.</p>
      {sent ? (
        <p className="mt-2 text-xs text-teal">Pedido enviado. A moderação vai revisar.</p>
      ) : (
        <button
          className="mt-2 text-xs text-amber-2 hover:underline"
          onClick={async () => {
            try {
              await api("/reports", { body: { targetType: "log", targetId: String(logId), reason: "Contestação de spoiler: o autor diz que não é spoiler" } });
              setSent(true);
            } catch (e) {
              alert(e instanceof ApiError ? e.message : "Erro ao enviar");
            }
          }}
        >
          Não é spoiler? Pedir revisão
        </button>
      )}
    </div>
  );
}

export function DeleteButton({ path, confirmText, redirectTo, label = "Excluir" }: { path: string; confirmText: string; redirectTo?: string; label?: string }) {
  const router = useRouter();
  return (
    <button
      className="text-xs text-dim hover:text-rust"
      onClick={async () => {
        if (!confirm(confirmText)) return;
        await api(path, { method: "DELETE" });
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      }}
    >
      {label}
    </button>
  );
}
