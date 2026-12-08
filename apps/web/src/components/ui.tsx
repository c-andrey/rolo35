// Componentes visuais sem estado (servem em Server e Client Components).
import Link from "next/link";
import type { FilmSummary, UserPublic } from "@claquete/shared";
import { starsText } from "@claquete/shared";

/** Pôster do TMDB ou, sem imagem, um pôster gerado (cor a partir do id + título tipográfico). */
export function Poster({ film, size = "md", link = true, className = "" }: { film: FilmSummary; size?: "sm" | "md" | "lg" | "fill"; link?: boolean; className?: string }) {
  const w = { sm: "w-[70px]", md: "w-full", lg: "w-[220px] md:w-[260px]", fill: "w-full" }[size];
  const hue = (film.id * 47) % 360;
  const inner = film.posterUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={film.posterUrl} alt={film.title} loading="lazy" className="h-full w-full object-cover" />
  ) : (
    <div
      className="flex h-full w-full flex-col justify-between p-2.5"
      style={{ background: `linear-gradient(160deg, hsl(${hue} 45% 28%), hsl(${(hue + 40) % 360} 50% 12%))` }}
    >
      <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-cream/60">{film.year ?? ""}</span>
      <span className={`font-display leading-tight text-cream ${size === "sm" ? "text-[10px]" : size === "lg" ? "text-2xl" : "text-sm"}`}>{film.title}</span>
    </div>
  );
  const box = (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-lg bg-ink-3 ring-1 ring-white/5 shadow-[0_8px_24px_-12px_rgba(0,0,0,.8)] ${w} ${className}`} title={`${film.title}${film.year ? ` (${film.year})` : ""}`}>
      {inner}
    </div>
  );
  return link ? (
    <Link href={`/filme/${film.id}`} className="block transition hover:-translate-y-0.5 hover:ring-amber/60">
      {box}
    </Link>
  ) : (
    box
  );
}

export function Avatar({ user, size = 32 }: { user: Pick<UserPublic, "displayName" | "avatarColor" | "handle">; size?: number }) {
  const initials = user.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-ink"
      style={{ width: size, height: size, background: user.avatarColor, fontSize: size * 0.4 }}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}

export function UserLink({ user, size = 24 }: { user: UserPublic; size?: number }) {
  return (
    <Link href={`/u/${user.handle}`} className="inline-flex items-center gap-2 font-semibold hover:text-amber-2">
      <Avatar user={user} size={size} />
      <span>{user.displayName}</span>
    </Link>
  );
}

export function Stars({ rating, className = "" }: { rating: number | null | undefined; className?: string }) {
  if (!rating) return null;
  return (
    <span className={`text-amber tracking-tight ${className}`} aria-label={`${rating / 2} de 5 estrelas`}>
      {starsText(rating)}
    </span>
  );
}

export function SectionTitle({ children, href, action, className = "" }: { children: React.ReactNode; href?: string; action?: string; className?: string }) {
  return (
    <div className={`mb-4 flex items-end justify-between gap-4 border-b border-line pb-2 ${className}`}>
      <h2 className="label">{children}</h2>
      {href && (
        <Link href={href} className="text-xs font-semibold text-mute hover:text-amber-2">
          {action ?? "ver tudo"} →
        </Link>
      )}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-mute">{children}</div>;
}

export function PosterGrid({ films, cols = "grid-cols-3 sm:grid-cols-4 md:grid-cols-6" }: { films: FilmSummary[]; cols?: string }) {
  return (
    <div className={`grid gap-3 ${cols}`}>
      {films.map((f) => (
        <Poster key={f.id} film={f} />
      ))}
    </div>
  );
}

export function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="text-center">
      <div className="font-display text-2xl text-cream">{value}</div>
      <div className="text-[11px] uppercase tracking-widest text-mute">{label}</div>
    </div>
  );
}

export function formatDate(d: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  return new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("pt-BR", opts);
}
