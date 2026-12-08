import { rewatchEvolution } from "@/server/diary";
import { Empty, Poster } from "@/components/ui";
import { loadProfile } from "../load";

export default async function Reassistidas(props: PageProps<"/u/[handle]/reassistidas">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const items = await rewatchEvolution(u.id);
  if (!items.length) return <Empty>Quando um filme é registrado mais de uma vez, aqui aparece como a sua opinião mudou com o tempo.</Empty>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((it) => (
        <div key={it.film.id} className="card flex gap-4 p-4">
          <Poster film={it.film} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg">{it.film.title}</p>
            <p className={`text-sm ${it.delta > 0 ? "text-teal" : it.delta < 0 ? "text-rust" : "text-mute"}`}>
              {it.delta > 0 ? `▲ subiu ${it.delta / 2}★` : it.delta < 0 ? `▼ caiu ${-it.delta / 2}★` : "opinião estável"}
            </p>
            <ol className="mt-2 flex flex-wrap items-end gap-3">
              {it.entries.map((e, i) => (
                <li key={i} className="text-center text-[11px] text-mute">
                  <div className="mx-auto w-5 rounded-t bg-amber/80" style={{ height: `${(e.rating ?? 0) * 4 + 2}px` }} />
                  {new Date(e.date + "T12:00:00").getFullYear()}
                </li>
              ))}
            </ol>
          </div>
        </div>
      ))}
    </div>
  );
}
