import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/server/auth";
import { GAME_INFO, gameKey } from "@/server/games";
import { GamePlayer } from "./player";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/jogos/[game]">) {
  const g = gameKey.safeParse((await params).game);
  return { title: g.success ? GAME_INFO[g.data].title : "Jogos" };
}

export default async function Jogo({ params }: PageProps<"/jogos/[game]">) {
  const g = gameKey.safeParse((await params).game);
  if (!g.success) notFound();
  const user = await currentUser();
  if (!user) redirect(`/entrar?next=/jogos/${g.data}`);
  const info = GAME_INFO[g.data];
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/jogos" className="label hover:!text-amber-2">← Jogos</Link>
      <h1 className="font-display mt-3 text-5xl">{info.title}</h1>
      <p className="mt-2 font-serif text-lg text-mute">{info.rules}</p>
      <GamePlayer game={g.data} />
    </div>
  );
}
