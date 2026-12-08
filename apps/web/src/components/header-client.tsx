"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

export function HeaderSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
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
        className="input w-36 rounded-full py-1.5 text-sm sm:w-56"
      />
    </form>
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
