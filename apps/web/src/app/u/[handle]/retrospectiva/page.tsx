import Link from "next/link";
import { yearInReview } from "@/server/insights";
import { Bars } from "@/components/charts";
import { Empty, Poster } from "@/components/ui";
import { loadProfile } from "../load";

const M = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export default async function Retro(props: PageProps<"/u/[handle]/retrospectiva">) {
  const { handle } = await props.params;
  const sp = await props.searchParams;
  const now = new Date().getFullYear();
  const year = Math.min(now, Math.max(1990, Number(sp.ano) || now));
  const u = await loadProfile(handle);
  const r = await yearInReview(u.id, year);
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Link href={`?ano=${year - 1}`} className="btn btn-ghost px-3">←</Link>
        <h2 className="font-display text-4xl">{year}</h2>
        {year < now && <Link href={`?ano=${year + 1}`} className="btn btn-ghost px-3">→</Link>}
      </div>
      {!r.n ? (
        <Empty>Nenhum filme registrado em {year}.</Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[[r.n, "sessões"], [r.new_films, "filmes novos"], [r.rewatches, "reassistidos"], [`${r.hours}h`, "de tela"], [r.cinema, "no cinema"]].map(([v, l]) => (
              <div key={String(l)} className="card p-4 text-center"><div className="font-display text-3xl text-amber-2">{v}</div><div className="text-xs text-mute">{l}</div></div>
            ))}
          </div>
          <div className="card p-5"><p className="label mb-3">Mês a mês</p><Bars data={r.months.map((v, i) => ({ label: M[i], value: v }))} height={140} /></div>
          {r.top.length > 0 && (
            <div>
              <p className="label mb-3">Os melhores do ano</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">{r.top.map((t) => <Poster key={t.film.id} film={t.film} />)}</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
