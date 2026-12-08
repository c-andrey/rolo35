import Link from "next/link";
import { listUsers } from "@/server/admin";
import { currentUser } from "@/server/auth";
import { UserActions } from "./actions";

export default async function AdminUsers(props: PageProps<"/admin/usuarios">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, Number(sp.p) || 1);
  const [users, me] = await Promise.all([listUsers(q, page), currentUser()]);
  return (
    <div className="space-y-4">
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Buscar por @, nome ou e-mail" className="input max-w-sm" /><button className="btn btn-ghost">Buscar</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-mute"><tr className="border-b border-line">{["Usuário", "E-mail", "Registros", "Cadastro", "Último acesso", "Papel", ""].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={`border-b border-line/50 ${u.banned ? "opacity-50" : ""}`}>
                <td className="px-3 py-2"><Link href={`/u/${u.handle}`} className="hover:text-amber-2">@{u.handle}</Link> <span className="text-mute">{u.displayName}</span></td>
                <td className="px-3 py-2 text-mute">{u.email}</td>
                <td className="px-3 py-2 tabular-nums">{u.logs}</td>
                <td className="px-3 py-2 text-mute">{new Date(u.createdAt).toLocaleDateString("pt-BR")}</td>
                <td className="px-3 py-2 text-mute">{u.lastSeenAt ? new Date(u.lastSeenAt).toLocaleDateString("pt-BR") : "—"}</td>
                <td className="px-3 py-2">{u.role === "admin" ? <span className="text-amber">admin</span> : "usuário"}{u.banned && <span className="ml-1 text-rust">suspenso</span>}</td>
                <td className="px-3 py-2">{me?.id !== u.id && <UserActions id={u.id} banned={u.banned} admin={u.role === "admin"} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        {page > 1 && <Link className="btn btn-ghost" href={`?q=${encodeURIComponent(q)}&p=${page - 1}`}>←</Link>}
        {users.length === 50 && <Link className="btn btn-ghost" href={`?q=${encodeURIComponent(q)}&p=${page + 1}`}>→</Link>}
      </div>
    </div>
  );
}
