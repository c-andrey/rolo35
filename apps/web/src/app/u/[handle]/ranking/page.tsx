import Link from "next/link";
import { currentUser } from "@/server/auth";
import { ranking } from "@/server/duels";
import { Empty, Poster } from "@/components/ui";
import { loadProfile } from "../load";

export default async function RankingPage(props: PageProps<"/u/[handle]/ranking">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const viewer = await currentUser();
  const r = await ranking(u.id, 200);
  const dueled = r.filter((x) => x.matches > 0);
  if (!dueled.length)
    return (
      <Empty>
        O ranking nasce dos duelos “qual você prefere?”.{" "}
        {viewer?.id === u.id && <Link href="/duelos" className="text-amber-2">Começar a duelar →</Link>}
      </Empty>
    );
  return (
    <div>
      <p className="mb-6 max-w-2xl text-sm text-mute">
        Ordem construída por {dueled.reduce((s, x) => s + x.matches, 0) / 2} duelos — não por estrelas. Filmes marcados com “provisório” ainda têm poucos confrontos.
        {viewer?.id === u.id && <> <Link href="/duelos" className="text-amber-2">Duelar mais</Link></>}
      </p>
      <ol className="grid gap-x-8 gap-y-2 md:grid-cols-2">
        {dueled.map((x, i) => (
          <li key={x.film.id} className="grid grid-cols-[44px_44px_1fr_auto] items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-ink-2">
            <span className={`font-display text-right text-2xl ${i < 3 ? "text-amber" : "text-mute"}`}>{i + 1}</span>
            <Poster film={x.film} size="sm" className="!w-11" />
            <Link href={`/filme/${x.film.id}`} className="truncate hover:text-amber-2">{x.film.title} <span className="text-xs text-mute">{x.film.year}</span></Link>
            <span className="text-right text-[11px] text-dim">{x.provisional ? "provisório" : `${x.matches} duelos`}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
