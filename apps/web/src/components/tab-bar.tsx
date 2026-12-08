"use client";
// Navegação inferior no celular (alcance do polegar), como num app. No desktop fica a barra do topo.
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  search: "M11 4a7 7 0 1 0 4.4 12.4L20 21M11 4a7 7 0 0 1 0 14",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  duel: "M5 19 19 5M14 5h5v5M5 5l5 5M19 19l-5-5M5 14v5h5",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
};

export function TabBar({ handle }: { handle: string | null }) {
  const path = usePathname();
  const tabs = [
    { href: "/", label: "Início", icon: I.home, on: path === "/" },
    { href: "/busca", label: "Buscar", icon: I.search, on: path.startsWith("/busca") },
    { href: "/pra-hoje", label: "Pra hoje", icon: I.moon, on: path.startsWith("/pra-hoje") },
    { href: "/duelos", label: "Duelos", icon: I.duel, on: path.startsWith("/duelos") },
    handle
      ? { href: "/progresso", label: "Você", icon: I.me, on: path.startsWith("/progresso") || path.startsWith(`/u/${handle}`) }
      : { href: "/entrar", label: "Entrar", icon: I.me, on: path.startsWith("/entrar") },
  ];
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={t.on ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${t.on ? "text-amber-2" : "text-mute"}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={t.icon} />
              </svg>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
