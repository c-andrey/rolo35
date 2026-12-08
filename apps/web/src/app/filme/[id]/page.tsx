import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { DIMENSIONS, MOODS_AFTER, flagEmoji, formatRuntime } from "@claquete/shared";
import { currentUser } from "@/server/auth";
import { getFilmDetail } from "@/server/tmdb";
import { filmCommunity, filmReviews, myFilmState } from "@/server/diary";
import { HttpError } from "@/server/http";
import { Poster, SectionTitle, Empty, Stars } from "@/components/ui";
import { Radar } from "@/components/charts";
import { LogButton } from "@/components/log-dialog";
import { WatchlistButton } from "@/components/interactive";
import { AddToList } from "@/components/add-to-list";
import { Moments } from "@/components/moments";
import { ReviewCard } from "@/components/review-card";

export const dynamic = "force-dynamic";

async function load(idStr: string) {
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) notFound();
  try {
    return await getFilmDetail(id);
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata(props: PageProps<"/filme/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  try {
    const f = await load(id);
    return { title: `${f.title}${f.year ? ` (${f.year})` : ""}`, description: f.overview.slice(0, 160), openGraph: { images: f.posterUrl ? [f.posterUrl] : [] } };
  } catch {
    return { title: "Filme" };
  }
}

export default async function FilmPage(props: PageProps<"/filme/[id]">) {
  const { id } = await props.params;
  const film = await load(id);
  const user = await currentUser();
  const [community, me, reviews] = await Promise.all([filmCommunity(film.id), user ? myFilmState(user.id, film.id) : null, filmReviews(film.id, user?.id ?? null)]);
  const ratedCount = community.histogram.reduce((a, b) => a + b, 0);
  const maxH = Math.max(1, ...community.histogram);
  const hasDims = Object.keys(community.dims).length >= 3;
  const moodTotal = community.moodsAfter.reduce((a, m) => a + m.n, 0);

  return (
    <div className="-mt-8">
      {/* cabeçalho com backdrop */}
      <div className="relative -mx-4 mb-8 h-56 overflow-hidden sm:h-80">
        {film.backdropUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={film.backdropUrl} alt="" className="h-full w-full object-cover opacity-60" />
        ) : (
          <div className="h-full w-full" style={{ background: `radial-gradient(ellipse at 30% 20%, hsl(${(film.id * 47) % 360} 40% 22%), var(--color-ink) 70%)` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
      </div>

      <div className="relative -mt-44 grid gap-8 sm:-mt-56 md:grid-cols-[260px_1fr]">
        <div className="mx-auto w-40 sm:w-48 md:w-full">
          <Poster film={film} size="fill" link={false} />
        </div>
        <div className="pt-2 md:pt-24">
          <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            {film.title} <span className="text-2xl text-mute sm:text-3xl">{film.year}</span>
          </h1>
          {film.originalTitle !== film.title && <p className="mt-1 text-sm italic text-mute">{film.originalTitle}</p>}
          <p className="mt-2 text-sm text-mute">
            {film.directors.length > 0 && (
              <>
                Direção de <span className="text-cream">{film.directors.map((d) => d.name).join(", ")}</span> ·{" "}
              </>
            )}
            {formatRuntime(film.runtime)} · {film.countries.map((c) => flagEmoji(c)).join(" ")}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {film.genres.map((g) => (
              <span key={g.id} className="rounded-full bg-ink-3 px-2.5 py-0.5 text-xs text-mute">
                {g.name}
              </span>
            ))}
          </div>
          {/* no celular as ações vêm antes da sinopse: registrar é a ação principal da página */}
          <div className="flex flex-col">
            <div className="order-2 md:order-1">
          {film.tagline && <p className="font-display mt-5 text-lg italic text-amber-2/90">“{film.tagline}”</p>}
          <p className="mt-3 max-w-2xl leading-relaxed text-cream/85">{film.overview || "Sem sinopse em português."}</p>

            </div>
            <div className="order-1 md:order-2">
          <div className="mt-5 flex flex-wrap md:mt-6 items-center gap-2">
            {user ? (
              <>
                <LogButton film={film} runtime={film.runtime} label={me?.watched ? "↻ Registrar de novo" : "✓ Assisti"} />
                <WatchlistButton filmId={film.id} initial={!!me?.inWatchlist} />
                <AddToList filmId={film.id} handle={user.handle} />
              </>
            ) : (
              <Link href={`/entrar?next=/filme/${film.id}`} className="btn btn-primary">
                Entre para registrar
              </Link>
            )}
            {film.trailerKey && (
              <a href={`https://www.youtube.com/watch?v=${film.trailerKey}`} target="_blank" rel="noreferrer" className="btn btn-ghost">
                ▶ Trailer
              </a>
            )}
          </div>
          {me?.watched && (
            <p className="mt-3 text-sm text-mute">
              Você viu {me.times}× {me.lastRating ? <>· sua nota: <Stars rating={me.lastRating} /></> : null} {me.liked && <span className="text-rust">♥</span>}
            </p>
          )}

            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <p className="label">Comunidade Escurinho</p>
              <div className="mt-3 flex items-end gap-5">
                <div>
                  <div className="font-display text-4xl text-amber">{community.average ? (community.average / 2).toFixed(1) : "—"}</div>
                  <div className="text-xs text-mute">{ratedCount} notas</div>
                </div>
                <div className="flex h-14 flex-1 items-end gap-0.5" title="Distribuição das notas (½ a 5 estrelas)">
                  {community.histogram.map((n, i) => (
                    <div key={i} className="flex-1 rounded-t-sm bg-amber/70" style={{ height: `${Math.max(4, (n / maxH) * 100)}%`, opacity: n ? 1 : 0.2 }} />
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-mute">
                <div><b className="block text-base text-cream">{community.watched}</b>viram</div>
                <div><b className="block text-base text-cream">{community.likes}</b>amaram</div>
                <div><b className="block text-base text-cream">{community.watchlisted}</b>querem ver</div>
              </div>
            </div>

            <div className="card p-5">
              <p className="label">Como o filme deixa as pessoas</p>
              {moodTotal ? (
                <ul className="mt-3 space-y-1.5">
                  {community.moodsAfter.slice(0, 5).map((m) => {
                    const meta = MOODS_AFTER.find((x) => x.key === m.mood);
                    return (
                      <li key={m.mood} className="grid grid-cols-[120px_1fr_auto] items-center gap-2 text-sm">
                        <span>{meta?.emoji} {meta?.label}</span>
                        <span className="h-2 rounded-full bg-ink-3"><span className="block h-full rounded-full bg-plum" style={{ width: `${(m.n / moodTotal) * 100}%` }} /></span>
                        <span className="text-xs text-mute">{Math.round((m.n / moodTotal) * 100)}%</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-mute">Ninguém contou ainda como saiu deste filme. Seja o primeiro ao registrar.</p>
              )}
            </div>
          </div>

          {hasDims && (
            <div className="card mt-6 grid items-center gap-4 p-5 sm:grid-cols-[260px_1fr]">
              <Radar
                axes={DIMENSIONS.map((d) => d.short)}
                series={[{ label: "média da comunidade", color: "var(--color-teal)", values: DIMENSIONS.map((d) => community.dims[d.key]?.avg ?? null) }]}
                size={240}
              />
              <div>
                <p className="label">Notas por aspecto</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {DIMENSIONS.map((d) => (
                    <li key={d.key} className="flex justify-between border-b border-line/50 py-1">
                      <span className="text-mute">{d.label}</span>
                      <span>{community.dims[d.key] ? `${community.dims[d.key].avg.toFixed(1)} / 5` : "—"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {film.providers.length > 0 && (
            <div className="mt-6">
              <p className="label mb-2">Onde assistir no Brasil</p>
              <div className="flex flex-wrap gap-2">
                {film.providers.map((p) => (
                  <a key={`${p.type}${p.id}`} href={film.providersLink ?? "#"} target="_blank" rel="noreferrer" className="chip !cursor-pointer" title={p.type === "flatrate" ? "assinatura" : p.type === "rent" ? "aluguel" : p.type === "buy" ? "compra" : "grátis"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.logoPath && <img src={p.logoPath} alt="" className="h-5 w-5 rounded" />}
                    {p.name}
                    <span className="text-[10px] text-dim">{p.type === "flatrate" ? "" : p.type === "rent" ? "aluguel" : p.type === "buy" ? "compra" : "grátis"}</span>
                  </a>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-dim">Disponibilidade via JustWatch/TMDB.</p>
            </div>
          )}
        </div>
      </div>

      <section className="mt-12">
        <SectionTitle>Momentos</SectionTitle>
        <Moments filmId={film.id} runtime={film.runtime} watched={!!me?.watched} viewerId={user?.id ?? null} />
      </section>

      <section className="mt-12">
        <SectionTitle>Resenhas</SectionTitle>
        {reviews.length ? reviews.map((r) => <ReviewCard key={r.id} log={r} viewerId={user?.id ?? null} showFilm={false} />) : <Empty>Ainda não há resenhas. Que tal escrever a primeira?</Empty>}
      </section>

      {film.cast.length > 0 && (
        <section className="mt-12">
          <SectionTitle>Elenco</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {film.cast.map((c) => (
              <span key={c.id} className="rounded-lg bg-ink-2 px-3 py-1.5 text-sm">
                {c.name}
                {c.character && <span className="text-mute"> · {c.character}</span>}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
