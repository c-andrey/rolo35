import Link from "next/link";
import { listReports } from "@/server/admin";
import { Empty } from "@/components/ui";
import { ReportActions } from "./actions";

const TYPE: Record<string, string> = { log: "Resenha", comment: "Comentário", moment: "Momento", list: "Lista", user: "Usuário" };

export default async function Denuncias(props: PageProps<"/admin/denuncias">) {
  const sp = await props.searchParams;
  const status = sp.s === "resolved" || sp.s === "dismissed" ? sp.s : "open";
  const reports = await listReports(status);
  const link = (t: string, id: string) => (t === "log" ? `/registro/${id}` : t === "list" ? `/lista/${id}` : null);
  return (
    <div className="space-y-4">
      <div className="flex gap-2">{[["open", "Abertas"], ["resolved", "Resolvidas"], ["dismissed", "Arquivadas"]].map(([k, l]) => <Link key={k} href={`?s=${k}`} className="chip" data-on={status === k}>{l}</Link>)}</div>
      {reports.length ? (
        <ul className="space-y-3">
          {reports.map((r) => {
            const href = link(r.targetType, r.targetId);
            return (
              <li key={r.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
                  <span className="rounded bg-ink-3 px-2 py-0.5 text-cream">{TYPE[r.targetType]}</span>
                  denunciado por @{r.reporter} · {new Date(r.createdAt).toLocaleString("pt-BR")}
                  {href && <Link href={href} className="text-amber-2">abrir</Link>}
                </div>
                <p className="mt-2 text-sm"><b>Motivo:</b> {r.reason}</p>
                {r.preview && <blockquote className="mt-2 border-l-2 border-line pl-3 text-sm text-mute">{r.preview.slice(0, 400)}</blockquote>}
                {status === "open" && <ReportActions id={r.id} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>Nenhuma denúncia aqui.</Empty>
      )}
    </div>
  );
}
