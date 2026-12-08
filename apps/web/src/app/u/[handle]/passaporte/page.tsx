import { CONTINENTS, flagEmoji } from "@claquete/shared";
import { passport } from "@/server/insights";
import { Empty } from "@/components/ui";
import { loadProfile } from "../load";

const names = new Intl.DisplayNames(["pt-BR"], { type: "region" });
const countryName = (iso: string) => { try { return names.of(iso) ?? iso; } catch { return iso; } };

export default async function Passaporte(props: PageProps<"/u/[handle]/passaporte">) {
  const { handle } = await props.params;
  const u = await loadProfile(handle);
  const p = await passport(u.id);
  if (!p.countries.length) return <Empty>Nenhum carimbo ainda. Cada país de produção de um filme que você registra vira um carimbo.</Empty>;
  const conts = [...Object.keys(CONTINENTS), "Outros"];
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {conts.map((c) => {
          const total = c === "Outros" ? 0 : (CONTINENTS as Record<string, readonly string[]>)[c].length;
          const visited = p.countries.filter((x) => x.continent === c).length;
          if (c === "Outros" && !visited) return null;
          return (
            <div key={c} className={`card p-4 ${visited ? "" : "opacity-50"}`}>
              <p className="text-xs text-mute">{c}</p>
              <p className="font-display text-2xl">{visited}{total ? <span className="text-sm text-dim">/{total}</span> : null}</p>
              {total > 0 && <div className="mt-2 h-1 rounded bg-ink-3"><div className="h-full rounded bg-amber" style={{ width: `${(visited / total) * 100}%` }} /></div>}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
        {p.countries.map((c, i) => (
          <div key={c.iso} className="relative flex aspect-square flex-col items-center justify-center rounded-full border-2 border-dashed p-3 text-center" style={{ borderColor: `hsl(${(i * 67) % 360} 50% 55% / .6)`, transform: `rotate(${((i * 37) % 17) - 8}deg)` }}>
            <span className="text-4xl">{flagEmoji(c.iso)}</span>
            <span className="font-display mt-1 text-sm leading-tight">{countryName(c.iso)}</span>
            <span className="text-[11px] text-mute">{c.count} {c.count === 1 ? "filme" : "filmes"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
