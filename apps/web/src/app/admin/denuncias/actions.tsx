"use client";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function ReportActions({ id }: { id: number }) {
  const router = useRouter();
  const act = async (action: "hide" | "dismiss") => {
    await api(`/admin/reports/${id}`, { body: { action } });
    router.refresh();
  };
  return (
    <div className="mt-3 flex gap-2">
      <button className="btn border border-rust/50 px-3 py-1 text-xs text-rust" onClick={() => confirm("Ocultar o conteúdo (ou suspender o usuário)?") && act("hide")}>Ocultar / suspender</button>
      <button className="btn btn-ghost px-3 py-1 text-xs" onClick={() => act("dismiss")}>Arquivar</button>
    </div>
  );
}
