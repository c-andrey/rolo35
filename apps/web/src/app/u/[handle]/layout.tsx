import { currentUser } from "@/server/auth";
import { profileStats } from "@/server/users";
import { compatibility } from "@/server/insights";
import { publicLevel } from "@/server/game";
import { Avatar, Stat } from "@/components/ui";
import { FollowButton, ReportButton } from "@/components/interactive";
import { ProfileTabs } from "./tabs";
import { loadProfile } from "./load";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ProfileLayout(props: LayoutProps<"/u/[handle]">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const viewer = await currentUser();
  const [stats, compat, lvl] = await Promise.all([
    profileStats(u.id, viewer?.id ?? null),
    viewer && viewer.id !== u.id ? compatibility(viewer.id, u.id) : null,
    publicLevel(u.id),
  ]);
  const isMe = viewer?.id === u.id;
  return (
    <div>
      <header className="flex flex-wrap items-center gap-6 border-b border-line pb-6">
        <Avatar user={u} size={88} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl font-extrabold">{u.displayName}</h1>
          <Link href={isMe ? "/progresso" : `/u/${u.handle}/desafios`} className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber/15 px-2.5 py-0.5 text-xs font-semibold text-amber-2 hover:bg-amber/25">
            Nível {lvl.level} · {lvl.title}
          </Link>
          <p className="text-sm text-mute">
            @{u.handle} · no Escurinho desde {new Date(u.createdAt).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
            {stats.followsMe && !isMe && <span className="ml-2 rounded bg-ink-3 px-1.5 py-0.5 text-[11px]">segue você</span>}
          </p>
          {u.bio && <p className="mt-2 max-w-xl text-cream/85">{u.bio}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {viewer && !isMe && <FollowButton handle={u.handle} following={stats.iFollow} />}
            {isMe && <Link href="/config" className="btn btn-ghost">Editar perfil</Link>}
            {compat && (
              <span className="inline-flex items-center gap-2 rounded-full border border-teal/40 bg-teal/10 px-3 py-1.5 text-sm text-teal" title={`${compat.commonCount} filmes em comum`}>
                🤝 <b>{compat.score}%</b> de compatibilidade
              </span>
            )}
            {viewer && !isMe && <ReportButton targetType="user" targetId={u.id} />}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-x-6 gap-y-3 sm:grid-cols-6">
          <Stat value={stats.films} label="filmes" />
          <Stat value={stats.thisYear} label="este ano" />
          <Stat value={stats.hours} label="horas" />
          <Stat value={stats.reviews} label="resenhas" />
          <Link href={`/u/${u.handle}/rede`}><Stat value={stats.followers} label="seguidores" /></Link>
          <Link href={`/u/${u.handle}/rede`}><Stat value={stats.following} label="seguindo" /></Link>
        </div>
      </header>
      <ProfileTabs handle={u.handle} />
      <div className="pt-8">{props.children}</div>
    </div>
  );
}
