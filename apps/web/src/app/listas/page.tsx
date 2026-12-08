import Link from "next/link";
import { currentUser } from "@/server/auth";
import { recentLists } from "@/server/collections";
import { Empty } from "@/components/ui";
import { ListCard } from "@/components/list-card";

export const dynamic = "force-dynamic";
export const metadata = { title: "Listas" };

export default async function Listas() {
  const user = await currentUser();
  const lists = await recentLists(40);
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl">Listas da comunidade</h1>
        {user && <Link href="/lista/nova" className="btn btn-primary">+ Nova lista</Link>}
      </div>
      {lists.length ? <div className="grid gap-3 md:grid-cols-2">{lists.map((l) => <ListCard key={l.id} list={l} />)}</div> : <Empty>Nenhuma lista pública ainda.</Empty>}
    </div>
  );
}
