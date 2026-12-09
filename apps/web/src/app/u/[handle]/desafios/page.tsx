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
            <span className="kicker">{c.done ? "Concluído" : "Em andamento"}</span>
          </div>
          <h3 className="font-display mt-2 text-xl">{c.title}</h3>
          <p className="text-sm text-mute">{c.description}</p>
          <div className="mt-3 h-1 bg-line"><div className="h-full bg-amber-2" style={{ width: `${(c.value / c.goal) * 100}%` }} /></div>
          <p className="mt-1 text-right text-xs tabular-nums text-mute">{c.value}/{c.goal}</p>
        </div>
      ))}
    </div>
  );
}
