import Link from "next/link";
import { currentUser } from "@/server/auth";
import { listsOf } from "@/server/collections";
import { Empty } from "@/components/ui";
import { ListCard } from "@/components/list-card";
import { loadProfile } from "../load";

export default async function Listas(props: PageProps<"/u/[handle]/listas">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const viewer = await currentUser();
  const lists = await listsOf(u.id, viewer?.id ?? null);
  return (
    <div className="space-y-4">
      {viewer?.id === u.id && <Link href="/lista/nova" className="btn btn-primary">+ Nova lista</Link>}
      {lists.length ? <div className="grid gap-3 md:grid-cols-2">{lists.map((l) => <ListCard key={l.id} list={l} />)}</div> : <Empty>Nenhuma lista.</Empty>}
    </div>
  );
}
