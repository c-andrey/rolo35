import { challenges } from "@/server/insights";
import { loadProfile } from "../load";

export default async function Desafios(props: PageProps<"/u/[handle]/desafios">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const list = await challenges(u.id);
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((c) => (
        <div key={c.key} className={`card p-5 ${c.done ? "border-amber/60" : ""}`}>
          <div className="flex items-start justify-between">
            <span className={`text-3xl ${c.done ? "" : "grayscale"}`}>{c.icon}</span>
            {c.done && <span className="rounded-full bg-amber px-2 py-0.5 text-[11px] font-bold text-ink">CONCLUÍDO</span>}
          </div>
          <h3 className="font-display mt-2 text-xl">{c.title}</h3>
          <p className="text-sm text-mute">{c.description}</p>
          <div className="mt-3 h-1.5 rounded-full bg-ink-3"><div className="h-full rounded-full bg-amber" style={{ width: `${(c.value / c.goal) * 100}%` }} /></div>
          <p className="mt-1 text-right text-xs tabular-nums text-mute">{c.value}/{c.goal}</p>
        </div>
      ))}
    </div>
  );
}
