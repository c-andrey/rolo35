import Link from "next/link";
import { currentUser } from "@/server/auth";
import { gamesHub } from "@/server/games";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jogos" };

const RESULT: Record<string, (score: number) => string> = {
  fotograma: (s) => `acertou na ${s}ª foto`,
  elenco: (s) => `acertou no ${s}º nome`,
  filmografia: (s) => `${s} ${s === 1 ? "filme" : "filmes"}`,
};

export default async function Jogos() {
  const user = await currentUser();
  const hub = await gamesHub(user?.id ?? null);
  return (
    <div className="space-y-10">
      <header className="border-b border-rule pb-8">
        <p className="kicker">Jogos do dia · nº {hub.number}</p>
        <h1 className="font-display mt-2 text-5xl sm:text-6xl">
          Três desafios, <em className="font-medium">todo dia.</em>
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-xl text-mute">
          O mesmo desafio para todo mundo, renovado à meia-noite. Vencer vale XP; depois dá para treinar à vontade.
        </p>
      </header>
      {!hub.available && <p className="border-y border-rust py-3 text-sm text-rust">Os jogos precisam do catálogo do TMDB e o servidor está em modo demonstração.</p>}
      <div className="grid gap-x-10 md:grid-cols-3">
        {hub.games.map((g, i) => (
          <Link key={g.key} href={user ? `/jogos/${g.key}` : `/entrar?next=/jogos/${g.key}`} className="group block border-t-[3px] border-rule py-5">
            <span className="font-display text-4xl text-amber-2">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="font-display mt-1 text-3xl group-hover:text-amber-2">{g.title}</h2>
            <p className="mt-1 font-serif text-lg">{g.tagline}</p>
            <p className="mt-2 text-sm leading-relaxed text-mute">{g.rules}</p>
            <p className="label mt-4">
              {g.today
                ? g.today.status === "playing"
                  ? "Em andamento · continuar"
                  : g.today.status === "won"
                    ? `Feito hoje · ${RESULT[g.key](g.today.score)}`
                    : `Feito hoje · ${g.key === "filmografia" ? RESULT[g.key](g.today.score) : "não foi dessa vez"}`
                : "Jogar o desafio de hoje"}
            </p>
            {g.players > 0 && (
              <p className="mt-1 text-xs text-mute">
                {g.players} {g.players === 1 ? "pessoa jogou" : "pessoas jogaram"} hoje · {g.winners} {g.winners === 1 ? "venceu" : "venceram"}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
