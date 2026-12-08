import Link from "next/link";
import type { UserPublic } from "@claquete/shared";
import { Avatar } from "./ui";

export function ListCard({
  list,
  compact = false,
}: {
  list: { id: number; title: string; count: number; posters: (string | null)[]; owner?: UserPublic; description?: string | null; isPublic?: boolean };
  compact?: boolean;
}) {
  return (
    <Link href={`/lista/${list.id}`} className={`card group flex gap-4 p-3 hover:border-amber/50 ${compact ? "items-center" : ""}`}>
      <div className="relative flex h-[72px] w-[110px] shrink-0">
        {Array.from({ length: 4 }).map((_, i) => {
          const p = list.posters[i];
          return (
            <div
              key={i}
              className="absolute top-0 h-[72px] w-[48px] overflow-hidden rounded-md ring-1 ring-ink"
              style={{ left: i * 20, zIndex: 4 - i, background: `hsl(${(list.id * 53 + i * 30) % 360} 30% ${22 - i * 3}%)` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p && <img src={p} alt="" className="h-full w-full object-cover" loading="lazy" />}
            </div>
          );
        })}
      </div>
      <div className="min-w-0">
        <div className="font-display truncate text-lg group-hover:text-amber-2">{list.title}</div>
        <div className="flex items-center gap-2 text-xs text-mute">
          {list.owner && (
            <>
              <Avatar user={list.owner} size={16} /> {list.owner.displayName} ·
            </>
          )}
          {list.count} filmes {list.isPublic === false && "· privada"}
        </div>
        {!compact && list.description && <p className="mt-1 line-clamp-2 text-sm text-mute">{list.description}</p>}
      </div>
    </Link>
  );
}
