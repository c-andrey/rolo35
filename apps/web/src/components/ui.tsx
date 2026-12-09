// Componentes visuais sem estado (servem em Server e Client Components).
import Link from "next/link";
import type { FilmSummary, UserPublic } from "@claquete/shared";
import { starsText } from "@claquete/shared";

/** Pôster do TMDB ou, sem imagem, uma "capa" tipográfica (fundo de papel + título em Bodoni). */
export function Poster({ film, size = "md", link = true, className = "" }: { film: FilmSummary; size?: "sm" | "md" | "lg" | "fill"; link?: boolean; className?: string }) {
  const w = { sm: "w-[70px]", md: "w-full", lg: "w-[220px] md:w-[260px]", fill: "w-full" }[size];
  const inner = film.posterUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={film.posterUrl} alt={film.title} loading="lazy" className="h-full w-full object-cover" />
  ) : (
    <div
      className="flex h-full w-full flex-col justify-between border border-line bg-ink-3 p-2.5"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-amber-2">{film.year ?? ""}</span>
      <span className={`font-display leading-tight text-cream ${size === "sm" ? "text-[10px]" : size === "lg" ? "text-2xl" : "text-sm"}`}>{film.title}</span>
    </div>
  );
  const box = (
    <div className={`relative aspect-[2/3] overflow-hidden bg-ink-3 ${w} ${className}`} title={`${film.title}${film.year ? ` (${film.year})` : ""}`}>
      {inner}
    </div>
  );
  return link ? (
    <Link href={`/filme/${film.id}`} className="block transition hover:opacity-85">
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
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-[#141414]"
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
    <span className={`text-amber-2 tracking-tight ${className}`} aria-label={`${rating / 2} de 5 estrelas`}>
      {starsText(rating)}
    </span>
  );
}

export function SectionTitle({ children, href, action, className = "" }: { children: React.ReactNode; href?: string; action?: string; className?: string }) {
  return (
    <div className={`section-head mb-5 flex items-baseline justify-between gap-4 ${className}`}>
      <h2 className="label !text-cream">{children}</h2>
      {href && (
        <Link href={href} className="label !text-amber-2 hover:underline">
          {action ?? "ver tudo"}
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
      <div className="label">{label}</div>
    </div>
  );
}

export function formatDate(d: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  return new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("pt-BR", opts);
}
