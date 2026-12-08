import Link from "next/link";
import { currentUser } from "@/server/auth";
import { searchFilms, trending } from "@/server/tmdb";
import { searchUsers } from "@/server/users";
import { Avatar, Empty, PosterGrid, SectionTitle } from "@/components/ui";
import { LogButton } from "@/components/log-dialog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buscar" };

export default async function Busca(props: PageProps<"/busca">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const user = await currentUser();
  const [films, users] = q ? await Promise.all([searchFilms(q), searchUsers(q)]) : [{ results: await trending(), totalPages: 1 }, []];
  return (
    <div className="space-y-10">
      <form className="flex gap-2" action="/busca">
        <input name="q" defaultValue={q} autoFocus placeholder="Título do filme, diretor ou @pessoa" className="input py-3 text-lg" />
        <button className="btn btn-primary">Buscar</button>
      </form>
      {users.length > 0 && (
        <section>
          <SectionTitle>Pessoas</SectionTitle>
          <div className="flex flex-wrap gap-3">
            {users.map((u) => (
              <Link key={u.id} href={`/u/${u.handle}`} className="card flex items-center gap-3 px-4 py-2 hover:border-amber/50">
                <Avatar user={u} size={32} />
                <span>
                  <span className="block font-semibold">{u.displayName}</span>
                  <span className="text-xs text-mute">@{u.handle}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section>
        <SectionTitle>{q ? `Filmes para “${q}”` : "Populares agora"}</SectionTitle>
        {films.results.length ? (
          user ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
              {films.results.map((f) => (
                <div key={f.id} className="space-y-2">
                  <PosterGrid films={[f]} cols="grid-cols-1" />
                  <LogButton film={f} label="✓ Assisti" className="btn btn-ghost w-full px-2 py-1 text-xs" />
                </div>
              ))}
            </div>
          ) : (
            <PosterGrid films={films.results} />
          )
        ) : (
          <Empty>Nada encontrado. Tente o título original ou outra grafia.</Empty>
        )}
      </section>
    </div>
  );
}
