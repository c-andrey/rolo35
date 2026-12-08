import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { myClubs } from "@/server/clubs";
import { Empty } from "@/components/ui";
import { ClubForms } from "./forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cineclubes" };

export default async function Cineclubes() {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/cineclubes");
  const clubs = await myClubs(user.id);
  return (
    <div className="space-y-8">
      <div>
        <p className="label text-amber">Cineclubes</p>
        <h1 className="font-display mt-2 text-4xl">Decidam juntos o que ver</h1>
        <p className="mt-2 max-w-xl text-mute">Crie um grupo, convide pelo código, proponham filmes e votem. As sugestões saem do que mais gente do grupo tem na watchlist e ninguém viu ainda.</p>
      </div>
      <ClubForms />
      {clubs.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {clubs.map((c) => (
            <Link key={c.id} href={`/cineclubes/${c.id}`} className="card p-5 hover:border-amber/50">
              <h2 className="font-display text-2xl">{c.name}</h2>
              {c.description && <p className="text-sm text-mute">{c.description}</p>}
              <p className="mt-2 text-xs text-mute">{c.members} membros{c.nextSession ? ` · próxima sessão: ${c.nextSession.title}` : ""}</p>
            </Link>
          ))}
        </div>
      ) : (
        <Empty>Você ainda não participa de nenhum cineclube.</Empty>
      )}
    </div>
  );
}
