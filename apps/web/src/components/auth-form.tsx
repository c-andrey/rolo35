"use client";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      if (mode === "signup") await api("/auth/signup", { body: { handle: f.handle, displayName: f.displayName, email: f.email, password: f.password } });
      else await api("/auth/login", { body: { login: f.login, password: f.password } });
      // navegação completa: o layout (servidor) precisa reler o cookie
      window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Não foi possível conectar");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-sm space-y-4 p-6">
      <h1 className="font-display text-3xl">{mode === "signup" ? "Crie sua conta" : "Bem-vindo de volta"}</h1>
      {mode === "signup" ? (
        <>
          <Field label="Nome" name="displayName" autoComplete="name" required />
          <Field label="Nome de usuário" name="handle" autoComplete="username" required pattern="[A-Za-z0-9_]{3,24}" hint="3–24 letras, números ou _" />
          <Field label="E-mail" name="email" type="email" autoComplete="email" required />
          <Field label="Senha" name="password" type="password" autoComplete="new-password" required minLength={8} hint="Pelo menos 8 caracteres" />
        </>
      ) : (
        <>
          <Field label="E-mail ou usuário" name="login" autoComplete="username" required />
          <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
        </>
      )}
      {err && <p className="rounded-lg bg-rust/15 px-3 py-2 text-sm text-rust" role="alert">{err}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : "Entrar"}
      </button>
      <p className="text-center text-sm text-mute">
        {mode === "signup" ? (
          <>Já tem conta? <Link className="text-amber-2 hover:underline" href="/entrar">Entrar</Link></>
        ) : (
          <>Novo por aqui? <Link className="text-amber-2 hover:underline" href="/cadastro">Criar conta</Link></>
        )}
      </p>
    </form>
  );
}

function Field({ label, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-mute">{label}</span>
      <input className="input" {...props} />
      {hint && <span className="text-xs text-dim">{hint}</span>}
    </label>
  );
}
