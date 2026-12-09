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
  { title: "Duelos", text: "Seu ranking nasce de escolhas lado a lado — “qual você prefere?” — e não só de estrelas.", href: "/duelos" },
  { title: "DNA cinéfilo", text: "Notas por aspecto (roteiro, fotografia, trilha…) viram um retrato do seu gosto e do quanto você é exigente.", href: "/entrar?next=/" },
  { title: "Pra hoje", text: "Diga seu humor e quanto tempo tem. A gente acha o filme certo na sua watchlist e nos seus streamings.", href: "/pra-hoje" },
  { title: "Momentos", text: "Marque cenas, falas e músicas no minuto exato. Com escudo de spoiler: só aparece o que você já viu.", href: "/busca?q=cidade" },
  { title: "Cineclubes", text: "Crie um grupo, proponha filmes, votem e marquem a sessão. Sugestões saem das watchlists de todos.", href: "/cineclubes" },
  { title: "Passaporte", text: "Carimbos de cada país e continente que você visitou pela tela, com desafios para ir mais longe.", href: "/entrar?next=/" },
];

export default async function Home(props: PageProps<"/">) {
  const page = Math.max(1, Math.min(50, Number((await props.searchParams).p) || 1));
  const user = await currentUser();
  const [trend, reviews, lists] = await Promise.all([trending().catch(() => []), recentReviews(user?.id ?? null, 8), recentLists(6)]);

  if (!user) {
    return (
      <div className="space-y-16">
        <section className="grid gap-10 border-b border-rule pb-12 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <p className="kicker">Diário de cinema · feito no Brasil</p>
            <h1 className="font-display mt-4 text-5xl leading-[1.02] sm:text-7xl">
              Cada filme que você vê <em className="font-medium">diz algo sobre você.</em>
            </h1>
            <p className="mt-6 max-w-xl font-serif text-xl leading-relaxed text-mute">
              Registre, avalie por aspecto, compare em duelos e descubra seu DNA cinéfilo. E quando bater a dúvida do que assistir, o Rolo 35 escolhe com você — ou com a sua turma.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/cadastro" className="btn btn-primary px-6 py-3">
                Começar meu diário
              </Link>
              <Link href="/entrar" className="btn btn-ghost px-6 py-3">
                Já tenho conta
              </Link>
            </div>
          </div>
          {trend.length >= 3 && (
            <figure className="hidden lg:block">
              <div className="grid grid-cols-3 gap-3">
                {trend.slice(0, 3).map((f, i) => (
                  <div key={f.id} className={i === 1 ? "-translate-y-6" : ""}>
                    <Poster film={f} link={false} />
                  </div>
                ))}
              </div>
              <figcaption className="mt-3 text-xs text-mute">Em alta nesta semana: {trend.slice(0, 3).map((f) => f.title).join(", ")}.</figcaption>
            </figure>
          )}
        </section>

        <section>
          <SectionTitle>O que só tem aqui</SectionTitle>
          <div className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Link key={f.title} href={f.href} className="group border-b border-line py-5">
                <span className="font-display text-3xl text-amber-2">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display mt-1 text-2xl group-hover:text-amber-2">{f.title}</h3>
                <p className="mt-1.5 font-serif text-[1.05rem] leading-relaxed text-mute">{f.text}</p>
              </Link>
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
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-8">
        <div>
          <p className="kicker">{saudacao()}</p>
          <h1 className="font-display mt-2 text-4xl sm:text-5xl">{user.displayName.split(" ")[0]}, <em className="font-medium">o que vamos ver?</em></h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/pra-hoje" className="btn btn-primary">Pra hoje</Link>
          <Link href="/jogos" className="btn btn-ghost">Jogos do dia</Link>
          <Link href="/duelos" className="btn btn-ghost">Duelar</Link>
          <Link href="/busca" className="btn btn-ghost">+ Registrar filme</Link>
        </div>
      </section>

      {page === 1 && <TrendingRow films={trend} />}

      <div className="lg:hidden">
        <ProgressCard p={prog} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_300px] lg:gap-0">
        <section className="lg:border-r lg:border-line lg:pr-10">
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
        <aside className="space-y-10 lg:pl-8">
          <div className="hidden lg:block">
            <ProgressCard p={prog} />
          </div>
          <div>
            <SectionTitle href="/cineclubes">Seus cineclubes</SectionTitle>
            {clubs.length ? (
              <ul>
                {clubs.map((c) => (
                  <li key={c.id}>
                    <Link href={`/cineclubes/${c.id}`} className="group block border-b border-line py-2.5">
                      <div className="font-display text-lg group-hover:text-amber-2">{c.name}</div>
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
    <Link href="/progresso" className="block bg-ink-2 p-5 transition hover:bg-ink-3">
      <div className="flex items-center gap-3">
        <Mark size={44} spin={!!ready} />
        <div className="min-w-0 flex-1">
          <p className="kicker">Nível {p.level.level}</p>
          <p className="font-display truncate text-xl font-bold leading-tight">{p.level.title}</p>
        </div>
        <span className={`text-right leading-none ${p.streak.atRisk ? "text-rust" : ""}`} title="Semanas seguidas com filme">
          <span className="font-display block text-2xl">{p.streak.weeks}</span>
          <span className="label !text-[0.6rem]">{p.streak.weeks === 1 ? "semana" : "semanas"}</span>
        </span>
      </div>
      <div className="xp-bar mt-3"><span style={{ width: `${Math.round(Math.min(1, p.level.progress) * 100)}%` }} /></div>
      <p className="mt-2 text-xs text-mute">
        {ready
          ? `${ready} ${ready === 1 ? "missão pronta" : "missões prontas"} para resgatar`
          : open.length
            ? `Missão: ${open[0].description}`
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
