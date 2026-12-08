import Link from "next/link";
import { DIMENSIONS } from "@claquete/shared";
import { currentUser } from "@/server/auth";
import { dna, tasteTwins } from "@/server/insights";
import { Radar, Bars, HBars } from "@/components/charts";
import { Avatar, Empty, Poster, SectionTitle } from "@/components/ui";
import { loadProfile } from "../load";

const DOW = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

export default async function DnaPage(props: PageProps<"/u/[handle]/dna">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const viewer = await currentUser();
  const d = await dna(u.id);
  const twins = viewer?.id === u.id ? await tasteTwins(u.id) : [];
  if (!d.films) return <Empty>Sem filmes no diário ainda — o DNA aparece conforme você registra.</Empty>;
  const ratedDims = d.dimensions.filter((x) => x.count > 0);
  return (
    <div className="space-y-10">
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="clap-stripes absolute inset-x-0 top-0 h-1.5 opacity-70" />
        <p className="label">Arquétipo</p>
        <h2 className="font-display mt-2 text-4xl text-amber-2">{d.archetype.title}</h2>
        <p className="mt-1 text-mute">{d.archetype.description}</p>
        <div className="mt-6 grid grid-cols-3 gap-4 sm:max-w-md">
          <div><div className="font-display text-3xl">{d.films}</div><div className="text-xs text-mute">registros</div></div>
          <div><div className="font-display text-3xl">{d.hours}h</div><div className="text-xs text-mute">de tela</div></div>
          <div><div className="font-display text-3xl">{d.averageRating ? (d.averageRating / 2).toFixed(1) : "—"}★</div><div className="text-xs text-mute">nota média</div></div>
        </div>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section className="card p-5">
          <p className="label mb-3">Exigência por aspecto</p>
          {ratedDims.length >= 3 ? (
            <>
              <Radar
                axes={DIMENSIONS.map((x) => x.short)}
                series={[
                  { label: "você", color: "var(--color-amber)", values: d.dimensions.map((x) => x.mine) },
                  { label: "comunidade", color: "var(--color-teal)", values: d.dimensions.map((x) => x.community), dashed: true },
                ]}
              />
              <p className="mt-3 text-sm text-mute">
                {(() => {
                  const diffs = ratedDims.filter((x) => x.community != null).map((x) => ({ ...x, diff: x.mine! - x.community! })).sort((a, b) => a.diff - b.diff);
                  if (!diffs.length) return null;
                  return <>Você é mais exigente com <b className="text-cream">{diffs[0].label.toLowerCase()}</b> e mais generoso com <b className="text-cream">{diffs[diffs.length - 1].label.toLowerCase()}</b>.</>;
                })()}
              </p>
            </>
          ) : (
            <p className="text-sm text-mute">Avalie pelo menos 3 aspectos (roteiro, fotografia, trilha…) ao registrar filmes para ver seu radar.</p>
          )}
        </section>
        <section className="card p-5">
          <p className="label mb-3">Gêneros (afinidade = nota acima da sua média)</p>
          <HBars data={d.genres.map((g) => ({ label: g.name, value: g.count, extra: `${g.count} · ${g.affinity > 0 ? "+" : ""}${(g.affinity / 2).toFixed(1)}★` }))} />
        </section>
        <section className="card p-5">
          <p className="label mb-3">Décadas</p>
          <Bars data={d.decades.map((x) => ({ label: `${String(x.decade).slice(2)}s`, value: x.count }))} />
        </section>
        <section className="card p-5">
          <p className="label mb-3">Dias em que você mais assiste</p>
          <Bars data={d.weekdays.map((v, i) => ({ label: DOW[i], value: v }))} color="var(--color-plum)" />
        </section>
        <section className="card p-5">
          <p className="label mb-3">Diretores de cabeceira</p>
          <HBars data={d.directors.map((x) => ({ label: x.name, value: x.count, extra: `${x.count} filmes` }))} color="var(--color-teal)" />
        </section>
        <section className="card p-5">
          <p className="label mb-3">Humor: como chega → como sai</p>
          {d.moodsBefore.length || d.moodsAfter.length ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <ul className="space-y-1">{d.moodsBefore.map((m) => <li key={m.mood}>{m.emoji} {m.label} <span className="text-mute">· {m.n}{m.avg ? ` · ${(m.avg / 2).toFixed(1)}★` : ""}</span></li>)}</ul>
              <ul className="space-y-1">{d.moodsAfter.map((m) => <li key={m.mood}>{m.emoji} {m.label} <span className="text-mute">· {m.n}</span></li>)}</ul>
            </div>
          ) : (
            <p className="text-sm text-mute">Conte seu humor ao registrar para descobrir, por exemplo, que você dá notas mais altas quando chega cansado.</p>
          )}
        </section>
      </div>

      {d.contrarian.length > 0 && (
        <section>
          <SectionTitle>Contra a maré — onde você discorda da comunidade</SectionTitle>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-8">
            {d.contrarian.map((c) => (
              <div key={c.film.id}>
                <Poster film={c.film} />
                <p className="mt-1 text-xs text-mute">você {(c.mine / 2).toFixed(1)}★ · média {(c.others / 2).toFixed(1)}★</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {twins.length > 0 && (
        <section>
          <SectionTitle>Almas gêmeas cinéfilas</SectionTitle>
          <div className="flex flex-wrap gap-3">
            {twins.map((t) => (
              <Link key={t.user.id} href={`/u/${t.user.handle}`} className="card flex items-center gap-3 px-4 py-2 hover:border-teal/60">
                <Avatar user={t.user} size={32} />
                <span><span className="block font-semibold">{t.user.displayName}</span><span className="text-xs text-teal">{t.score}% · {t.common} em comum</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
