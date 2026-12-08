import Link from "next/link";
import { currentUser } from "@/server/auth";
import { userDiary } from "@/server/diary";
import { Empty, Poster, Stars } from "@/components/ui";
import { MoodBadges } from "@/components/review-card";
import { loadProfile } from "../load";

export default async function Diario(props: PageProps<"/u/[handle]/diario">) {
  const { handle } = await props.params;
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.p) || 1);
  const u = await loadProfile(handle);
  const viewer = await currentUser();
  const items = await userDiary(u.id, viewer?.id ?? null, page);
  if (!items.length && page === 1) return <Empty>Diário vazio.</Empty>;
  // agrupa por mês
  const groups = new Map<string, typeof items>();
  for (const l of items) {
    const k = new Date(l.watchedOn + "T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  return (
    <div className="space-y-8">
      {[...groups].map(([month, logs]) => (
        <section key={month}>
          <h2 className="font-display mb-3 text-xl capitalize text-amber-2">{month}</h2>
          <ul className="divide-y divide-line/60">
            {logs.map((l) => (
              <li key={l.id} className="grid grid-cols-[40px_44px_1fr_auto] items-center gap-4 py-2.5">
                <span className="font-display text-2xl text-mute">{l.watchedOn.slice(8)}</span>
                <Poster film={l.film} size="sm" className="!w-11" />
                <div className="min-w-0">
                  <Link href={`/registro/${l.id}`} className="font-display text-lg hover:text-amber-2">
                    {l.film.title} <span className="text-sm text-mute">{l.film.year}</span>
                  </Link>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {l.rewatch && <span className="text-mute">↻</span>}
                    {l.review && <span className="text-mute">✎ resenha</span>}
                    <MoodBadges log={l} />
                  </div>
                </div>
                <span className="text-right text-sm"><Stars rating={l.rating} /> {l.liked && <span className="text-rust">♥</span>}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="flex justify-between">
        {page > 1 ? <Link className="btn btn-ghost" href={`?p=${page - 1}`}>← Mais recentes</Link> : <span />}
        {items.length === 50 && <Link className="btn btn-ghost" href={`?p=${page + 1}`}>Mais antigos →</Link>}
      </div>
    </div>
  );
}
