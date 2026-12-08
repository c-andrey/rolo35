"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

export function ClubForms() {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<{ id: number }>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      const { id } = await fn();
      router.push(`/cineclubes/${id}`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro");
    }
  };
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form className="card flex gap-2 p-4" onSubmit={run(() => api("/clubs", { body: { name } }))}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do novo cineclube" className="input" minLength={2} required />
        <button className="btn btn-primary">Criar</button>
      </form>
      <form className="card flex gap-2 p-4" onSubmit={run(() => api("/clubs/join", { body: { code } }))}>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Código de convite" className="input uppercase" required />
        <button className="btn btn-ghost">Entrar</button>
      </form>
      {err && <p className="text-sm text-rust">{err}</p>}
    </div>
  );
}
