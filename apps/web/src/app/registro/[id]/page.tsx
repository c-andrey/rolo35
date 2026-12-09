import { notFound } from "next/navigation";
import Link from "next/link";
import { DIMENSIONS } from "@claquete/shared";
import { currentUser } from "@/server/auth";
import { getLog, listComments } from "@/server/diary";
import { HttpError } from "@/server/http";
import { ReviewCard } from "@/components/review-card";
import { Poster, SectionTitle, formatDate } from "@/components/ui";
import { Comments } from "@/components/comments";
import { DeleteButton, SpoilerAppeal } from "@/components/interactive";

export const dynamic = "force-dynamic";

export default async function LogPage(props: PageProps<"/registro/[id]">) {
  const { id } = await props.params;
  const user = await currentUser();
  let log;
  try {
    log = await getLog(Number(id), user?.id ?? null);
  } catch (e) {
    if (e instanceof HttpError) notFound();
    throw e;
  }
  const comments = await listComments(log.id);
  const dims = DIMENSIONS.filter((d) => log.dims[d.key]);
  return (
    <div className="grid gap-8 md:grid-cols-[200px_1fr]">
      <div className="mx-auto w-40 md:w-full">
        <Poster film={log.film} />
      </div>
      <div>
        <p className="label">
          Registro de <Link href={`/u/${log.user.handle}`} className="text-amber-2">{log.user.displayName}</Link> · {formatDate(log.watchedOn)}
        </p>
        {user?.id === log.user.id && (log.spoilerBy === "ai" || log.spoilerBy === "community") && (
          <SpoilerAppeal logId={log.id} reason={log.spoilerReason} by={log.spoilerBy} />
        )}
        <ReviewCard log={{ ...log, review: log.review }} viewerId={user?.id ?? null} showFilm />
        {dims.length > 0 && (
          <div className="card mb-6 grid grid-cols-2 gap-2 p-4 text-sm sm:grid-cols-3">
            {dims.map((d) => (
              <div key={d.key} className="flex justify-between gap-2">
                <span className="text-mute">{d.label}</span>
                <span className="text-amber">{"●".repeat(log.dims[d.key])}<span className="text-ink-3">{"●".repeat(5 - log.dims[d.key])}</span></span>
              </div>
            ))}
          </div>
        )}
        {user?.id === log.user.id && <DeleteButton path={`/logs/${log.id}`} confirmText="Excluir este registro do diário?" redirectTo={`/u/${user.handle}`} label="Excluir registro" />}
        <section id="comentarios" className="mt-8">
          <SectionTitle>Comentários</SectionTitle>
          <Comments logId={log.id} initial={comments} viewer={user ? { id: user.id, handle: user.handle } : null} ownerId={log.user.id} />
        </section>
      </div>
    </div>
  );
}
