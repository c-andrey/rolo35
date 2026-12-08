"use client";
import { useState } from "react";
import type { UserPublic } from "@claquete/shared";
import { api, ApiError } from "@/lib/api";
import { Avatar } from "./ui";
import { ReportButton } from "./interactive";

type C = { id: number; body: string; createdAt: string; user: UserPublic };

export function Comments({ logId, initial, viewer, ownerId }: { logId: number; initial: C[]; viewer: { id: string; handle: string } | null; ownerId: string }) {
  const [items, setItems] = useState(initial);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const reload = async () => setItems((await api<{ comments: C[] }>(`/logs/${logId}/comments`)).comments);
  return (
    <div className="space-y-4">
      {items.length === 0 && <p className="text-sm text-mute">Nenhum comentário ainda.</p>}
      {items.map((c) => (
        <div key={c.id} className="flex gap-3">
          <Avatar user={c.user} size={28} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-mute">
              <b className="text-cream">{c.user.displayName}</b> {new Date(c.createdAt).toLocaleDateString("pt-BR")}
              {viewer && (viewer.id === c.user.id || viewer.id === ownerId) && (
                <button className="hover:text-rust" onClick={async () => { await api(`/comments/${c.id}`, { method: "DELETE" }); reload(); }}>apagar</button>
              )}
              {viewer && viewer.id !== c.user.id && <ReportButton targetType="comment" targetId={c.id} />}
            </div>
            <p className="whitespace-pre-line text-[15px]">{c.body}</p>
          </div>
        </div>
      ))}
      {viewer && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr(null);
            try {
              await api(`/logs/${logId}/comments`, { body: { body: text } });
              setText("");
              reload();
            } catch (e) {
              setErr(e instanceof ApiError ? e.message : "Erro");
            }
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Escreva um comentário…" className="input" />
          <button className="btn btn-primary" disabled={!text.trim()}>Enviar</button>
        </form>
      )}
      {err && <p className="text-sm text-rust">{err}</p>}
    </div>
  );
}
