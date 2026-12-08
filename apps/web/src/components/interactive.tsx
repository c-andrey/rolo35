"use client";
// Pequenas peças interativas reaproveitadas pelas páginas (todas falam com /api/v1).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api, ApiError } from "@/lib/api";

export function Spoiler({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  return (
    <button onClick={() => setOpen(true)} className="w-full rounded-lg border border-dashed border-rust/40 bg-rust/5 px-3 py-2 text-left text-sm text-rust">
      ⚠️ Esta resenha tem spoilers — toque para ler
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
  if (state === "sent") return <span className="text-[11px] text-dim">denunciado</span>;
  return (
    <button
      className="text-[11px] text-dim hover:text-rust"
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
      denunciar
    </button>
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
