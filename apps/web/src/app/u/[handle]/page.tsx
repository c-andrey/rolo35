import Link from "next/link";
import { sql as dsql } from "drizzle-orm";
import { currentUser } from "@/server/auth";
import { userDiary } from "@/server/diary";
import { ranking } from "@/server/duels";
import { challenges, dna } from "@/server/insights";
import { Empty, Poster, SectionTitle, Stars } from "@/components/ui";
import { ReviewCard } from "@/components/review-card";
import { loadProfile } from "./load";
import { queryLogs } from "@/server/diary";

export default async function Overview(props: PageProps<"/u/[handle]">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const viewer = await currentUser();
  const [diary, top, ch, d, reviews] = await Promise.all([
    userDiary(u.id, viewer?.id ?? null),
    ranking(u.id, 4),
    challenges(u.id),
    dna(u.id),
    queryLogs(dsql`l.user_id = ${u.id} and l.review is not null`, viewer?.id ?? null, { limit: 3, order: dsql`l.created_at desc` }),
  ]);
  const done = ch.filter((c) => c.done);
  const base = `/u/${u.handle}`;
  if (!diary.length) return <Empty>{viewer?.id === u.id ? "Seu diário está vazio. Busque um filme que você viu e registre!" : "Nenhum filme registrado ainda."}</Empty>;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
      <div className="space-y-10">
        {top.length >= 2 && (
          <section>
            <SectionTitle href={`${base}/ranking`}>Topo do ranking (duelos)</SectionTitle>
            <div className="grid grid-cols-4 gap-3">
              {top.map((t) => (
                <div key={t.film.id} className="relative">
                  <Poster film={t.film} />
                  <span className="font-display absolute -left-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-amber text-lg text-ink">{t.position}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        <section>
          <SectionTitle href={`${base}/diario`}>Visto recentemente</SectionTitle>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
            {diary.slice(0, 12).map((l) => (
              <div key={l.id}>
                <Poster film={l.film} />
                <div className="mt-1 flex justify-between text-[11px]"><Stars rating={l.rating} />{l.liked && <span className="text-rust">♥</span>}</div>
              </div>
            ))}
          </div>
        </section>
        {reviews.length > 0 && (
          <section>
            <SectionTitle href={`${base}/diario`}>Resenhas recentes</SectionTitle>
            {reviews.map((r) => <ReviewCard key={r.id} log={r} viewerId={viewer?.id ?? null} />)}
          </section>
        )}
      </div>
      <aside className="space-y-8">
        <Link href={`${base}/dna`} className="card block p-5 hover:border-amber/50">
          <p className="label">DNA cinéfilo</p>
          <p className="font-display mt-2 text-2xl text-amber-2">{d.archetype.title}</p>
          <p className="mt-1 text-sm text-mute">{d.archetype.description}</p>
        </Link>
        <div>
          <SectionTitle href={`${base}/desafios`}>Conquistas</SectionTitle>
          {done.length ? (
            <div className="flex flex-wrap gap-2">{done.map((c) => <span key={c.key} title={c.description} className="rounded-full bg-amber/15 px-3 py-1 text-sm text-amber-2">{c.icon} {c.title}</span>)}</div>
          ) : (
            <p className="text-sm text-mute">Nenhum desafio completo ainda.</p>
          )}
        </div>
      </aside>
    </div>
  );
}
