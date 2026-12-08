import Link from "next/link";
import { overview, retention, timeseries, topContent } from "@/server/admin";
import { demoMode } from "@/server/tmdb";
import { Bars, HBars, Line } from "@/components/charts";
import { Poster } from "@/components/ui";
import { MOODS_BEFORE, VENUES } from "@claquete/shared";

export default async function AdminHome(props: PageProps<"/admin">) {
  const sp = await props.searchParams;
  const days = [7, 30, 90, 365].includes(Number(sp.d)) ? Number(sp.d) : 30;
  const [k, series, cohorts, top] = await Promise.all([overview(), timeseries(days), retention(8), topContent()]);
  const kpi = (label: string, value: number | string, sub?: string) => (
    <div className="card p-4">
      <p className="text-xs text-mute">{label}</p>
      <p className="font-display text-3xl">{value}</p>
      {sub && <p className="text-[11px] text-dim">{sub}</p>}
    </div>
  );
  const stick = k.mau ? Math.round((k.dau / k.mau) * 100) : 0;
  return (
    <div className="space-y-8">
      {demoMode() && <p className="rounded-lg bg-amber/15 px-3 py-2 text-sm text-amber-2">⚠ TMDB_API_KEY ausente: catálogo em modo demonstração.</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
        {kpi("Usuários", k.users, `+${k.users_7d} em 7d · +${k.users_30d} em 30d`)}
        {kpi("Ativos hoje (DAU)", k.dau)}
        {kpi("Ativos 7d (WAU)", k.wau)}
        {kpi("Ativos 30d (MAU)", k.mau, `stickiness DAU/MAU ${stick}%`)}
        {kpi("App × Web (30d)", `${k.mobile_mau} × ${k.web_mau}`, "usuários por plataforma")}
        {kpi("Denúncias abertas", k.open_reports)}
        {kpi("Registros", k.logs, `+${k.logs_7d} em 7d`)}
        {kpi("Resenhas", k.reviews)}
        {kpi("Listas", k.lists)}
        {kpi("Momentos", k.moments)}
        {kpi("Duelos", k.duels)}
        {kpi("Cineclubes", k.clubs, `${k.films} filmes no catálogo local`)}
      </div>

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <p className="label">Atividade diária</p>
          <div className="flex gap-1">{[7, 30, 90, 365].map((d) => <Link key={d} href={`?d=${d}`} className="chip" data-on={d === days}>{d}d</Link>)}</div>
        </div>
        <Line
          series={[
            { label: "ativos", color: "var(--color-teal)", values: series.map((s) => s.active) },
            { label: "registros", color: "var(--color-amber)", values: series.map((s) => s.logs) },
            { label: "cadastros", color: "var(--color-plum)", values: series.map((s) => s.signups) },
            { label: "resenhas", color: "var(--color-rust)", values: series.map((s) => s.reviews) },
          ]}
        />
        <div className="mt-1 flex justify-between text-[10px] text-dim"><span>{series[0]?.day}</span><span>{series.at(-1)?.day}</span></div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <p className="label mb-3">Adoção das features próprias (usuários)</p>
          <HBars data={top.features.map((f) => ({ label: f.feature, value: f.users }))} color="var(--color-teal)" />
        </section>
        <section className="card overflow-x-auto p-5">
          <p className="label mb-3">Retenção por coorte semanal</p>
          <table className="w-full text-xs tabular-nums">
            <thead><tr className="text-dim"><th className="text-left font-normal">semana</th><th className="font-normal">n</th>{Array.from({ length: 8 }, (_, i) => <th key={i} className="font-normal">S{i}</th>)}</tr></thead>
            <tbody>
              {cohorts.map((c) => (
                <tr key={c.cohort}>
                  <td className="py-1 text-mute">{c.cohort.slice(5)}</td>
                  <td className="text-center">{c.size}</td>
                  {Array.from({ length: 8 }, (_, i) => {
                    const v = c.weeks[i];
                    const pct = v !== undefined && c.size ? Math.round((v / c.size) * 100) : null;
                    return <td key={i} className="p-0.5 text-center"><span className="block rounded py-1" style={{ background: pct !== null ? `color-mix(in oklab, var(--color-teal) ${pct}%, transparent)` : undefined }}>{pct !== null ? `${pct}%` : ""}</span></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card p-5">
          <p className="label mb-3">Gêneros mais registrados</p>
          <HBars data={top.genres.map((g) => ({ label: g.name, value: g.count }))} />
        </section>
        <section className="card p-5">
          <p className="label mb-3">Humor de chegada · local da sessão</p>
          <Bars data={top.moods.map((m) => ({ label: MOODS_BEFORE.find((x) => x.key === m.mood)?.emoji ?? m.mood, value: m.n }))} color="var(--color-plum)" height={90} />
          <div className="mt-4"><Bars data={top.venues.map((v) => ({ label: VENUES.find((x) => x.key === v.venue)?.label ?? v.venue, value: v.n }))} color="var(--color-amber)" height={90} /></div>
        </section>
      </div>

      <section>
        <p className="label mb-3">Mais registrados (30 dias)</p>
        <div className="grid grid-cols-5 gap-3 md:grid-cols-10">
          {top.films.map((f) => (
            <div key={f.film.id}><Poster film={f.film} /><p className="mt-1 text-[11px] text-mute">{f.logs} reg.{f.avg ? ` · ${(f.avg / 2).toFixed(1)}★` : ""}</p></div>
          ))}
        </div>
      </section>
    </div>
  );
}
