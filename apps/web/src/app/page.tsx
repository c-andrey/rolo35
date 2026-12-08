import Link from "next/link";
import { progress } from "@/server/game";
import { Mark } from "@/components/logo";
import { currentUser } from "@/server/auth";
import { feed, recentReviews } from "@/server/diary";
import { trending } from "@/server/tmdb";
import { recentLists } from "@/server/collections";
import { myClubs } from "@/server/clubs";
import { ReviewCard } from "@/components/review-card";
import { Empty, Poster, SectionTitle } from "@/components/ui";
import { ListCard } from "@/components/list-card";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: "⚔️", title: "Duelos", text: "Seu ranking nasce de escolhas lado a lado — “qual você prefere?” — e não só de estrelas.", href: "/duelos" },
  { icon: "🧬", title: "DNA cinéfilo", text: "Notas por aspecto (roteiro, fotografia, trilha…) viram um retrato do seu gosto e do quanto você é exigente.", href: "/entrar?next=/" },
  { icon: "🌙", title: "Pra hoje", text: "Diga seu humor e quanto tempo tem. A gente acha o filme certo na sua watchlist e nos seus streamings.", href: "/pra-hoje" },
  { icon: "⏱️", title: "Momentos", text: "Marque cenas, falas e músicas no minuto exato. Com escudo de spoiler: só aparece o que você já viu.", href: "/busca?q=cidade" },
  { icon: "🎟️", title: "Cineclubes", text: "Crie um grupo, proponha filmes, votem e marquem a sessão. Sugestões saem das watchlists de todos.", href: "/cineclubes" },
  { icon: "🌍", title: "Passaporte", text: "Carimbos de cada país e continente que você visitou pela tela, com desafios para ir mais longe.", href: "/entrar?next=/" },
];

export default async function Home(props: PageProps<"/">) {
  const page = Math.max(1, Math.min(50, Number((await props.searchParams).p) || 1));
  const user = await currentUser();
  const [trend, reviews, lists] = await Promise.all([trending().catch(() => []), recentReviews(user?.id ?? null, 8), recentLists(6)]);

  if (!user) {
    return (
      <div className="space-y-16">
        <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-ink-3 via-ink-2 to-ink px-6 py-14 sm:px-12">
          <div className="clap-stripes absolute inset-x-0 top-0 h-2 opacity-80" />
          <p className="label text-amber">diário de cinema · feito no Brasil</p>
          <h1 className="font-display mt-3 max-w-2xl text-4xl leading-[1.05] sm:text-6xl">
            Cada filme que você vê <em className="text-amber-2">diz algo sobre você.</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-mute">
            Registre, avalie por aspecto, compare em duelos e descubra seu DNA cinéfilo. E quando bater a dúvida do que assistir, o Escurinhe escolhe com você — ou com a sua turma.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/cadastro" className="btn btn-primary px-6 py-3 text-base">
              Começar meu diário
            </Link>
            <Link href="/entrar" className="btn btn-ghost px-6 py-3 text-base">
              Já tenho conta
            </Link>
          </div>
          <div className="pointer-events-none absolute -right-10 bottom-0 hidden w-[420px] grid-cols-4 gap-2 opacity-70 [mask-image:linear-gradient(to_left,black,transparent)] lg:grid">
            {trend.slice(0, 8).map((f) => (
              <Poster key={f.id} film={f} link={false} />
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>O que só tem aqui</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-5">
                <div className="text-3xl">{f.icon}</div>
                <h3 className="font-display mt-3 text-xl">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-mute">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <TrendingRow films={trend} />
        {reviews.length > 0 && (
          <section>
            <SectionTitle>Resenhas recentes</SectionTitle>
            {reviews.map((r) => (
              <ReviewCard key={r.id} log={r} viewerId={null} />
            ))}
          </section>
        )}
      </div>
    );
  }

  const [items, clubs, prog] = await Promise.all([feed(user.id, page), myClubs(user.id), progress(user.id)]);
  return (
    <div className="space-y-12">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">{saudacao()}</p>
          <h1 className="font-display mt-1 text-4xl">{user.displayName.split(" ")[0]}, o que vamos ver?</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/pra-hoje" className="btn btn-primary">🌙 Pra hoje</Link>
          <Link href="/duelos" className="btn btn-ghost">⚔️ Duelar</Link>
          <Link href="/busca" className="btn btn-ghost">+ Registrar filme</Link>
        </div>
      </section>

      {page === 1 && <TrendingRow films={trend} />}

      <div className="lg:hidden">
        <ProgressCard p={prog} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <section>
          <SectionTitle>{page > 1 ? `Da sua rede · página ${page}` : "Da sua rede"}</SectionTitle>
          {items.length ? (
            items.map((r) => <ReviewCard key={r.id} log={r} viewerId={user.id} />)
          ) : (
            <Empty>
              Seu feed aparece aqui. Registre um filme ou siga pessoas —{" "}
              <Link href="/busca" className="text-amber-2 hover:underline">comece buscando</Link>.
            </Empty>
          )}
          {(items.length === 30 || page > 1) && (
            <nav className="mt-6 flex justify-between gap-3" aria-label="Paginação do feed">
              {page > 1 ? <Link href={page === 2 ? "/" : `/?p=${page - 1}`} className="btn btn-ghost">← Mais recentes</Link> : <span />}
              {items.length === 30 && <Link href={`/?p=${page + 1}`} className="btn btn-ghost">Mais antigos →</Link>}
            </nav>
          )}
          {page === 1 && reviews.length > 0 && items.length < 5 && (
            <div className="mt-10">
              <SectionTitle>Resenhas da comunidade</SectionTitle>
              {reviews.map((r) => (
                <ReviewCard key={r.id} log={r} viewerId={user.id} />
              ))}
            </div>
          )}
        </section>
        <aside className="space-y-8">
          <div className="hidden lg:block">
            <ProgressCard p={prog} />
          </div>
          <div>
            <SectionTitle href="/cineclubes">Seus cineclubes</SectionTitle>
            {clubs.length ? (
              <ul className="space-y-2">
                {clubs.map((c) => (
                  <li key={c.id}>
                    <Link href={`/cineclubes/${c.id}`} className="card block p-3 hover:border-amber/50">
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-xs text-mute">
                        {c.members} membros{c.nextSession ? ` · próxima: ${c.nextSession.title}` : ""}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                Junte a turma e decidam juntos o filme da sexta. <Link href="/cineclubes" className="text-amber-2">Criar cineclube</Link>
              </Empty>
            )}
          </div>
          {lists.length > 0 && (
            <div>
              <SectionTitle href="/listas">Listas novas</SectionTitle>
              <div className="space-y-3">
                {lists.slice(0, 4).map((l) => (
                  <ListCard key={l.id} list={l} compact />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function TrendingRow({ films }: { films: Awaited<ReturnType<typeof trending>> }) {
  if (!films.length) return null;
  return (
    <section>
      <SectionTitle>Em alta nesta semana</SectionTitle>
      <div className="scroll-row">
        {films.map((f) => (
          <Poster key={f.id} film={f} />
        ))}
      </div>
    </section>
  );
}

function ProgressCard({ p }: { p: Awaited<ReturnType<typeof progress>> }) {
  const open = p.missions.filter((m) => !m.claimed);
  const ready = p.missions.filter((m) => m.done && !m.claimed).length;
  return (
    <Link href="/progresso" className="card block p-4 transition hover:border-amber/50">
      <div className="flex items-center gap-3">
        <Mark size={44} mood={ready ? "wide" : "open"} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-mute">Nível {p.level.level}</p>
          <p className="font-display truncate text-lg font-extrabold leading-tight">{p.level.title}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-sm font-bold ${p.streak.atRisk ? "bg-rust/20 text-rust" : "bg-ink-3"}`} title="Semanas seguidas com filme">
          🔥 {p.streak.weeks}
        </span>
      </div>
      <div className="xp-bar mt-3"><span style={{ width: `${Math.round(Math.min(1, p.level.progress) * 100)}%` }} /></div>
      <p className="mt-2 text-xs text-mute">
        {ready
          ? `🎁 ${ready} ${ready === 1 ? "missão pronta" : "missões prontas"} para resgatar`
          : open.length
            ? `Missão: ${open[0].icon} ${open[0].description}`
            : "Todas as missões da semana feitas!"}
        {p.streak.atRisk && " · sequência em risco"}
      </p>
    </Link>
  );
}

function saudacao() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }));
  return h < 5 ? "Sessão da madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}
