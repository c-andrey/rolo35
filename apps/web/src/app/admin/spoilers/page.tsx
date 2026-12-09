import Link from "next/link";
import { spoilerQueue } from "@/server/spoilers";
import { Empty } from "@/components/ui";
import { SpoilerActions } from "./actions";

const TABS = [
  ["spoiler", "Marcadas como spoiler"],
  ["error", "Falharam"],
  ["pending", "Na fila"],
  ["clean", "Liberadas"],
] as const;

export default async function Spoilers(props: PageProps<"/admin/spoilers">) {
  const sp = await props.searchParams;
  const status = TABS.find(([k]) => k === sp.s)?.[0] ?? "spoiler";
  const q = await spoilerQueue(status);
  return (
    <div className="space-y-4">
      <p className="text-sm text-mute">
        Toda resenha nova passa por uma análise de spoiler com IA ({q.enabled ? <span className="text-teal">ligada: {q.model}</span> : <span className="text-rust">desligada: nenhuma chave de IA configurada</span>}).
        Enquanto analisa e quando a IA acha spoiler, a resenha fica escondida atrás do “toque para ler”. Aqui você corrige a IA.
      </p>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`?s=${k}`} className="chip" data-on={status === k}>
            {l} <span className="text-dim">{q.counts[k] ?? 0}</span>
          </Link>
        ))}
      </div>
      {q.items.length ? (
        <ul className="space-y-3">
          {q.items.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
                {r.contested && <span className="rounded bg-rust/20 px-2 py-0.5 text-rust">autor contestou</span>}
                {r.flags > 0 && <span className="rounded bg-amber/15 px-2 py-0.5 text-amber-2">🙋 {r.flags} {r.flags === 1 ? "leitor avisou" : "leitores avisaram"}</span>}
                {r.by === "community" && <span className="text-mute">escondida pelos leitores</span>}
                <span className="text-cream">{r.title} {r.year && `(${r.year})`}</span> · @{r.handle}
                {r.at && <>· {new Date(r.at).toLocaleString("pt-BR")}</>}
                {r.by && <>· {r.by === "admin" ? "moderação" : r.by}</>}
                <Link href={`/registro/${r.id}`} className="text-amber-2">abrir</Link>
              </div>
              {r.reason && <p className="mt-2 text-sm"><b>Motivo:</b> {r.reason}</p>}
              <blockquote className="mt-2 whitespace-pre-line border-l-2 border-line pl-3 text-sm text-mute">{r.review.slice(0, 1200)}</blockquote>
              <SpoilerActions id={r.id} status={status} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Nada aqui.</Empty>
      )}
    </div>
  );
}
