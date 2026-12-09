import { notFound } from "next/navigation";
import { currentUser } from "@/server/auth";
import { getList } from "@/server/collections";
import { HttpError } from "@/server/http";
import { Empty, Poster, UserLink } from "@/components/ui";
import { DeleteButton, ReportButton } from "@/components/interactive";
import { ListEditor } from "./editor";

export const dynamic = "force-dynamic";

export default async function ListaPage(props: PageProps<"/lista/[id]">) {
  const { id } = await props.params;
  const user = await currentUser();
  let list;
  try {
    list = await getList(Number(id), user?.id ?? null);
  } catch (e) {
    if (e instanceof HttpError) notFound();
    throw e;
  }
  const mine = user?.id === list.owner.id;
  return (
    <div className="space-y-6">
      <div>
        <UserLink user={list.owner} />
        <h1 className="font-display mt-2 text-4xl">{list.title}</h1>
        {list.description && <p className="mt-2 max-w-2xl whitespace-pre-line text-cream/85">{list.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-mute">
          <span>{list.items.length} filmes{!list.isPublic && " · privada"}</span>
          {user && list.progress !== null && list.items.length > 0 && (
            <span className="inline-flex items-center gap-2">
              você viu {list.progress} de {list.items.length}
              <span className="inline-block h-1.5 w-24 rounded bg-ink-3"><span className="block h-full rounded bg-teal" style={{ width: `${(list.progress / list.items.length) * 100}%` }} /></span>
            </span>
          )}
          {mine && <DeleteButton path={`/lists/${list.id}`} confirmText="Excluir esta lista?" redirectTo={`/u/${list.owner.handle}/listas`} label="Excluir lista" />}
          {user && !mine && <ReportButton targetType="list" targetId={list.id} />}
        </div>
      </div>
      {mine ? (
        <ListEditor listId={list.id} ranked={list.ranked} initial={list.items.map((i) => i.film)} />
      ) : list.items.length ? (
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 md:grid-cols-6">
          {list.items.map((i) => (
            <div key={i.film.id} className={`relative ${i.watched ? "" : "opacity-90"}`}>
              {list.ranked && <span className="font-display absolute -left-2 -top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-amber text-on-amber">{i.position}</span>}
              <Poster film={i.film} />
              {i.watched && <span className="absolute bottom-1 right-1 rounded bg-teal px-1 text-[10px] font-bold text-ink">✓ visto</span>}
              {i.note && <p className="mt-1 text-xs text-mute">{i.note}</p>}
            </div>
          ))}
        </div>
      ) : (
        <Empty>Lista vazia.</Empty>
      )}
    </div>
  );
}
