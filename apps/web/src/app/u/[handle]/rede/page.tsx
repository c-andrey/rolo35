import Link from "next/link";
import { followList } from "@/server/users";
import { Avatar, SectionTitle } from "@/components/ui";
import { loadProfile } from "../load";

export default async function Rede(props: PageProps<"/u/[handle]/rede">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const [followers, following] = await Promise.all([followList(u.handle, "followers"), followList(u.handle, "following")]);
  const col = (title: string, list: typeof followers) => (
    <section>
      <SectionTitle>{title}</SectionTitle>
      {list.length ? (
        <ul className="space-y-2">{list.map((x) => <li key={x.id}><Link href={`/u/${x.handle}`} className="flex items-center gap-3 hover:text-amber-2"><Avatar user={x} size={28} /> {x.displayName} <span className="text-xs text-mute">@{x.handle}</span></Link></li>)}</ul>
      ) : <p className="text-sm text-mute">Ninguém ainda.</p>}
    </section>
  );
  return <div className="grid gap-10 md:grid-cols-2">{col("Seguidores", followers)}{col("Seguindo", following)}</div>;
}
