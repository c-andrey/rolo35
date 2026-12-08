import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/admin");
  if (user.role !== "admin") notFound();
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-line pb-4">
        <h1 className="font-display mr-4 text-3xl">Painel</h1>
        <Link href="/admin" className="chip">Estatísticas</Link>
        <Link href="/admin/usuarios" className="chip">Usuários</Link>
        <Link href="/admin/denuncias" className="chip">Denúncias</Link>
        <Link href="/admin/spoilers" className="chip">Spoilers (IA)</Link>
      </div>
      {children}
    </div>
  );
}
