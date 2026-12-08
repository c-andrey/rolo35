"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

export function SpoilerActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const act = async (action: "clean" | "spoiler" | "recheck") => {
    setBusy(true);
    try {
      await api(`/admin/spoilers/${id}`, { body: { action } });
      router.refresh();
    } catch (e) {
      alert(e instanceof ApiError ? e.message : "Erro");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {status !== "clean" && <button disabled={busy} className="btn border border-teal/50 px-3 py-1 text-xs text-teal" onClick={() => act("clean")}>Não é spoiler</button>}
      {status !== "spoiler" && <button disabled={busy} className="btn border border-rust/50 px-3 py-1 text-xs text-rust" onClick={() => act("spoiler")}>É spoiler</button>}
      <button disabled={busy} className="btn btn-ghost px-3 py-1 text-xs" onClick={() => act("recheck")}>Analisar de novo</button>
    </div>
  );
}
