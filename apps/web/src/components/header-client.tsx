"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

export function HeaderSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <>
    <a href="/busca" aria-label="Buscar" className="grid h-9 w-9 place-items-center text-cream hover:text-amber-2 sm:hidden">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
    </a>
    <form
      className="hidden sm:block"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/busca?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar filmes, pessoas…"
        aria-label="Buscar"
        className="input w-56 py-1.5 text-sm lg:w-64"
      />
    </form>
    </>
  );
}

export function LogoutButton() {
  return (
    <button
      className="block w-full border-t border-line px-4 py-2 text-left text-rust hover:bg-ink-3"
      onClick={async () => {
        await api("/auth/logout", { method: "POST", body: {} });
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- recarga completa para o layout reler o cookie
        window.location.href = "/";
      }}
    >
      Sair
    </button>
  );
}

/** Alterna papel (claro) e papel preto (escuro). A escolha fica no navegador; sem escolha, vale o sistema. */
export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };
  return (
    <button onClick={toggle} aria-label="Alternar tema claro/escuro" title="Tema claro/escuro" className="grid h-9 w-9 place-items-center text-cream hover:text-amber-2">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
      </svg>
    </button>
  );
}
