import Link from "next/link";
import { MOODS_AFTER, MOODS_BEFORE, VENUES, type LogEntry } from "@claquete/shared";
import { Avatar, Poster, Stars, formatDate } from "./ui";
import { LikeButton, ReportButton, Spoiler, SpoilerFlagButton } from "./interactive";

export function MoodBadges({ log }: { log: Pick<LogEntry, "moodBefore" | "moodAfter" | "venue"> }) {
  const b = MOODS_BEFORE.find((m) => m.key === log.moodBefore);
  const a = MOODS_AFTER.find((m) => m.key === log.moodAfter);
  const v = VENUES.find((x) => x.key === log.venue);
  if (!b && !a && !v) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px] text-mute">
      {b && <span title="Como chegou">{b.label.toLowerCase()}</span>}
      {b && a && <span className="text-dim">→</span>}
      {a && <span title="Como saiu">{a.label.toLowerCase()}</span>}
      {v && <span className="ml-1">· {v.label.toLowerCase()}</span>}
    </span>
  );
}

export function ReviewCard({ log, viewerId, showFilm = true }: { log: LogEntry; viewerId: string | null; showFilm?: boolean }) {
  const text = log.review && (
    <div className="prose-review mt-2 whitespace-pre-line text-cream">
      {log.review.length > 600 ? (
        <>
          {log.review.slice(0, 600)}…{" "}
          <Link href={`/registro/${log.id}`} className="text-amber-2 hover:underline">
            ler tudo
          </Link>
        </>
      ) : (
        log.review
      )}
    </div>
  );
  return (
    <article className="flex gap-5 border-b border-line py-6 first:pt-0 last:border-0">
      {showFilm && (
        <div className="w-16 shrink-0 sm:w-20">
          <Poster film={log.film} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <Link href={`/u/${log.user.handle}`} className="kicker inline-flex items-center gap-2 hover:underline">
          <Avatar user={log.user} size={20} /> {log.user.displayName} {log.rewatch ? "reviu" : "assistiu"}
        </Link>
        {showFilm && (
          <h3 className="mt-1">
            <Link href={`/filme/${log.film.id}`} className="font-display text-2xl leading-tight hover:text-amber-2">
              {log.film.title} <span className="font-sans text-base font-normal text-mute">{log.film.year}</span>
            </Link>
          </h3>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
          <Stars rating={log.rating} className="text-sm" />
          {log.liked && <span className="text-rust">♥</span>}
          <Link href={`/registro/${log.id}`} className="hover:text-cream">
            {formatDate(log.watchedOn)}
          </Link>
          <MoodBadges log={log} />
        </div>
        {text && (log.spoilers ? <Spoiler by={log.spoilerBy} reason={log.spoilerReason}>{text}</Spoiler> : text)}
        <div className="mt-2 flex items-center gap-4">
          <LikeButton logId={log.id} liked={log.likedByMe} likes={log.likes} canLike={!!viewerId} />
          <Link href={`/registro/${log.id}#comentarios`} className="text-xs text-mute hover:text-cream">
            Comentários · {log.comments}
          </Link>
          {viewerId && viewerId !== log.user.id && log.review && !log.spoilers && <SpoilerFlagButton logId={log.id} />}
          {viewerId && viewerId !== log.user.id && <ReportButton targetType="log" targetId={log.id} />}
        </div>
      </div>
    </article>
  );
}
