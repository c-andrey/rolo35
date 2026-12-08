import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { league, progress } from "@/server/game";
import { Avatar, SectionTitle } from "@/components/ui";
import { Mark } from "@/components/logo";
import { ClaimButton } from "./claim";

export const metadata: Metadata = { title: "Progresso" };
export const dynamic = "force-dynamic";

export default async function Progresso() {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/progresso");
  const [p, table] = await Promise.all([progress(user.id), league(user.id)]);
  const { level, streak } = p;
  const pct = Math.round(Math.min(1, level.progress) * 100);
  return (
    <div className="space-y-10">
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rotate-45 bg-gradient-to-b from-amber/25 to-transparent blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <Mark size={84} mood={pct >= 80 ? "wide" : "open"} />
          <div className="min-w-0 flex-1">
            <p className="label">Nível {level.level}</p>
            <h1 className="font-display text-4xl font-extrabold sm:text-5xl">{level.title}</h1>
            <div className="mt-4 max-w-xl">
              <div className="xp-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso até o próximo nível">
                <span style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-mute">
                <b className="tabular-nums text-cream">{level.xp} XP</b> · faltam {level.next - level.xp} para{" "}
                {"nextTitle" in level && level.nextTitle ? <b className="text-cream">{level.nextTitle}</b> : "a próxima estrela"}
              </p>
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 text-center sm:w-64">
            <div className="rounded-xl bg-ink-3 p-3">
              <div className="font-display text-3xl font-extrabold tabular-nums">{p.weekXp}</div>
              <div className="text-xs text-mute">XP nesta semana</div>
            </div>
            <div className={`rounded-xl p-3 ${streak.atRisk ? "bg-rust/15 ring-1 ring-rust/50" : "bg-ink-3"}`}>
              <div className="font-display text-3xl font-extrabold tabular-nums">🔥 {streak.weeks}</div>
              <div className="text-xs text-mute">{streak.weeks === 1 ? "semana seguida" : "semanas seguidas"}</div>
            </div>
          </div>
        </div>
        <p className="relative mt-5 text-sm text-mute">
          {streak.atRisk
            ? "⚠️ Sua sequência acaba no domingo: registre um filme nesta semana para mantê-la."
            : streak.safeThisWeek
              ? `Sequência garantida nesta semana. Recorde: ${streak.best} ${streak.best === 1 ? "semana" : "semanas"}.`
              : "Registre um filme por semana para começar uma sequência."}
        </p>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <section>
          <SectionTitle>Missões da semana</SectionTitle>
          <p className="-mt-2 mb-4 text-sm text-mute">Três missões novas toda segunda, iguais para todo mundo. Cada uma vale {p.missions[0]?.xp ?? 50} XP.</p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {p.missions.map((m) => (
              <div key={m.key} className={`card flex flex-col p-4 ${m.claimed ? "opacity-70" : m.done ? "border-amber/60" : ""}`}>
                <div className="text-3xl">{m.icon}</div>
                <h3 className="font-display mt-2 text-lg font-bold">{m.title}</h3>
                <p className="flex-1 text-sm text-mute">{m.description}</p>
                <div className="xp-bar mt-3"><span style={{ width: `${(m.value / m.goal) * 100}%` }} /></div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs tabular-nums text-mute">{m.value}/{m.goal}</span>
                  {m.claimed ? <span className="text-xs font-semibold text-teal">✓ resgatada</span> : m.done ? <ClaimButton mission={m.key} xp={m.xp} /> : null}
                </div>
              </div>
            ))}
          </div>

          <SectionTitle className="mt-10">De onde vem o XP</SectionTitle>
          <div className="card divide-y divide-line">
            {p.breakdown.map((b) => (
              <div key={b.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="flex-1">
                  {b.label}
                  {"note" in b && b.note && <span className="ml-2 text-xs text-dim">({b.note})</span>}
                </span>
                <span className="w-14 text-right tabular-nums text-mute">+{b.xp}</span>
                <span className="w-16 text-right font-semibold tabular-nums">{b.total}</span>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-10">
          <div>
            <SectionTitle>Liga da semana</SectionTitle>
            <p className="-mt-2 mb-3 text-sm text-mute">Você e quem você segue, por XP desde segunda.</p>
            {table.length > 1 ? (
              <ol className="card divide-y divide-line">
                {table.slice(0, 15).map((r) => (
                  <li key={r.user.id} className={`flex items-center gap-3 px-4 py-2.5 ${r.me ? "bg-amber/10" : ""}`}>
                    <span className={`w-6 text-center font-display font-extrabold ${r.position <= 3 ? "text-amber-2" : "text-dim"}`}>
                      {r.position <= 3 ? ["🥇", "🥈", "🥉"][r.position - 1] : r.position}
                    </span>
                    <Avatar user={r.user} size={28} />
                    <Link href={`/u/${r.user.handle}`} className="min-w-0 flex-1 truncate text-sm hover:underline">
                      {r.me ? "Você" : r.user.displayName}
                    </Link>
                    <span className="text-sm font-semibold tabular-nums">{r.xp}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="card p-4 text-sm text-mute">
                Siga amigos para disputar a liga. <Link href="/busca" className="text-amber-2">Encontrar pessoas</Link>
              </div>
            )}
          </div>
          <div>
            <SectionTitle>Os níveis</SectionTitle>
            <ol className="space-y-1.5 text-sm">
              {p.levels.map((l, i) => {
                const cur = i + 1 === Math.min(level.level, p.levels.length);
                return (
                  <li key={l.title} className={`flex justify-between rounded-lg px-3 py-1.5 ${cur ? "bg-amber/15 font-semibold text-amber-2" : level.xp >= l.min ? "text-cream" : "text-dim"}`}>
                    <span>{i + 1}. {l.title}</span>
                    <span className="tabular-nums">{l.min}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
