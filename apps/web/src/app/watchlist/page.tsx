import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/server/auth";
import { getWatchlist } from "@/server/collections";
import { Empty, PosterGrid } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Watchlist" };

export default async function Watchlist(props: PageProps<"/watchlist">) {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/watchlist");
  const sp = await props.searchParams;
  const mine = sp.mine === "1" && user.providers.length > 0;
  const items = await getWatchlist(user.id, { onlyMyProviders: mine ? user.providers : undefined });
  const minutes = items.reduce((s, i) => s + (i.runtime ?? 0), 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Watchlist</h1>
          <p className="text-sm text-mute">{items.length} filmes · {Math.round(minutes / 60)} horas de tela pela frente</p>
        </div>
        <div className="flex gap-2">
          <Link href="/watchlist" className="chip" data-on={!mine}>Todos</Link>
          {user.providers.length > 0 ? <Link href="/watchlist?mine=1" className="chip" data-on={mine}>Nos meus streamings</Link> : <Link href="/config" className="chip">Configurar streamings</Link>}
          <Link href="/pra-hoje" className="btn btn-primary">🌙 Escolher pra hoje</Link>
        </div>
      </div>
      {items.length ? <PosterGrid films={items.map((i) => i.film)} /> : <Empty>{mine ? "Nenhum filme da watchlist está nos seus streamings agora." : "Sua watchlist está vazia. Use “+ Watchlist” na página de um filme."}</Empty>}
    </div>
  );
}
