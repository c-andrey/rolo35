"use client";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function UserActions({ id, banned, admin }: { id: string; banned: boolean; admin: boolean }) {
  const router = useRouter();
  const act = async (action: string, msg: string) => {
    if (!confirm(msg)) return;
    await api(`/admin/users/${id}`, { body: { action } });
    router.refresh();
  };
  return (
    <div className="flex gap-3 text-xs">
      {banned ? <button className="text-teal" onClick={() => act("unban", "Reativar esta conta?")}>reativar</button> : <button className="text-rust" onClick={() => act("ban", "Suspender esta conta? As sessões serão encerradas.")}>suspender</button>}
      {admin ? <button className="text-mute" onClick={() => act("remove_admin", "Remover admin?")}>remover admin</button> : <button className="text-mute" onClick={() => act("make_admin", "Tornar admin?")}>tornar admin</button>}
    </div>
  );
}
