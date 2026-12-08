"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

export function NewListForm() {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="card mx-auto max-w-lg space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          const { id } = await api<{ id: number }>("/lists", {
            body: { title: f.get("title"), description: f.get("description") || null, ranked: f.get("ranked") === "on", isPublic: f.get("private") !== "on" },
          });
          router.push(`/lista/${id}`);
        } catch (e) {
          setErr(e instanceof ApiError ? e.message : "Erro");
        }
      }}
    >
      <h1 className="font-display text-3xl">Nova lista</h1>
      <input name="title" required maxLength={120} placeholder="Título" className="input" />
      <textarea name="description" maxLength={4000} placeholder="Descrição (opcional)" className="input min-h-24" />
      <label className="flex items-center gap-2 text-sm text-mute"><input type="checkbox" name="ranked" className="accent-amber" /> Lista numerada (ranking)</label>
      <label className="flex items-center gap-2 text-sm text-mute"><input type="checkbox" name="private" className="accent-amber" /> Privada (só eu vejo)</label>
      {err && <p className="text-sm text-rust">{err}</p>}
      <button className="btn btn-primary">Criar lista</button>
    </form>
  );
}
