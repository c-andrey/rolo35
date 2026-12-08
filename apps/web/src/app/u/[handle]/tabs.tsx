"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["", "Visão geral"],
  ["diario", "Diário"],
  ["dna", "DNA"],
  ["ranking", "Ranking"],
  ["passaporte", "Passaporte"],
  ["desafios", "Desafios"],
  ["listas", "Listas"],
  ["reassistidas", "Reassistidas"],
  ["retrospectiva", "Retrospectiva"],
] as const;

export function ProfileTabs({ handle }: { handle: string }) {
  const path = usePathname();
  const base = `/u/${handle}`;
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4">
      {TABS.map(([slug, label]) => {
        const href = slug ? `${base}/${slug}` : base;
        const on = decodeURIComponent(path) === href;
        return (
          <Link key={slug} href={href} className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium ${on ? "border-amber text-cream" : "border-transparent text-mute hover:text-cream"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
