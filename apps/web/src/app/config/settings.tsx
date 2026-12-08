"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BR_PROVIDERS } from "@claquete/shared";
import { api, ApiError } from "@/lib/api";
import { Avatar } from "@/components/ui";
import { Importer } from "./importer";

const COLORS = ["#e8a33d", "#d9534f", "#5bc0de", "#7cb342", "#ab47bc", "#ff7043", "#26a69a", "#5c6bc0", "#ec407a"];

export function Settings({ user }: { user: { displayName: string; bio: string | null; avatarColor: string; providers: number[]; handle: string } }) {
  const router = useRouter();
  const [p, setP] = useState(user);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : "Erro" });
    }
  };
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="font-display text-4xl">Configurações</h1>
      {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-teal/15 text-teal" : "bg-rust/15 text-rust"}`}>{msg.text}</p>}
      <section className="card space-y-4 p-5">
        <h2 className="label">Perfil</h2>
        <div className="flex items-center gap-4">
          <Avatar user={{ ...p, handle: user.handle }} size={56} />
          <div className="flex flex-wrap gap-2">{COLORS.map((c) => <button key={c} aria-label={c} onClick={() => setP({ ...p, avatarColor: c })} className={`h-7 w-7 rounded-full ${p.avatarColor === c ? "ring-2 ring-cream ring-offset-2 ring-offset-ink-2" : ""}`} style={{ background: c }} />)}</div>
        </div>
        <input className="input" value={p.displayName} maxLength={60} onChange={(e) => setP({ ...p, displayName: e.target.value })} />
        <textarea className="input min-h-20" value={p.bio ?? ""} maxLength={500} placeholder="Bio" onChange={(e) => setP({ ...p, bio: e.target.value })} />
        <h2 className="label pt-2">Meus streamings</h2>
        <p className="text-xs text-mute">Usados no “Pra hoje” e no filtro da watchlist.</p>
        <div className="flex flex-wrap gap-2">
          {BR_PROVIDERS.map((s) => {
            const on = p.providers.includes(s.id);
            return <button key={s.id} className="chip" data-on={on} onClick={() => setP({ ...p, providers: on ? p.providers.filter((x) => x !== s.id) : [...p.providers, s.id] })}>{s.name}</button>;
          })}
        </div>
        <button className="btn btn-primary" onClick={() => run(() => api("/me", { method: "PATCH", body: { displayName: p.displayName, bio: p.bio || null, avatarColor: p.avatarColor, providers: p.providers } }), "Perfil salvo")}>Salvar</button>
      </section>

      <section className="card p-5">
        <h2 className="label mb-3">Senha</h2>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => api("/me/password", { body: { current: f.get("current"), next: f.get("next") } }), "Senha alterada"); e.currentTarget.reset(); }}>
          <input name="current" type="password" placeholder="Senha atual" className="input flex-1" required autoComplete="current-password" />
          <input name="next" type="password" placeholder="Nova senha (8+)" className="input flex-1" required minLength={8} autoComplete="new-password" />
          <button className="btn btn-ghost">Alterar</button>
        </form>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="label">Importar histórico</h2>
        <Importer />
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="label">Seus dados (LGPD)</h2>
        <a href="/api/v1/me/export" className="btn btn-ghost">⬇ Exportar meus dados (JSON)</a>
        <form className="flex flex-wrap gap-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); const pw = new FormData(e.currentTarget).get("password"); if (!confirm("Excluir sua conta e todos os seus dados? Isso não pode ser desfeito.")) return; run(async () => { await api("/me/delete", { body: { password: pw } }); window.location.replace(window.location.origin); }, "Conta excluída"); }}>
          <input name="password" type="password" placeholder="Confirme sua senha" className="input flex-1" required />
          <button className="btn border border-rust/50 text-rust hover:bg-rust/10">Excluir conta</button>
        </form>
      </section>
    </div>
  );
}
