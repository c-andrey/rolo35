"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { celebrate } from "@/components/xp-toast";

export function ClaimButton({ mission, xp }: { mission: string; xp: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <button
        className="btn btn-primary px-3 py-1 text-xs"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const before = await api<{ level: { level: number } }>("/me/progress");
            const p = await api<{ level: { level: number; title: string } }>(`/me/missions/${mission}`, { body: {} });
            celebrate({ gained: xp, level: p.level.level, title: p.level.title, levelUp: p.level.level > before.level.level });
            router.refresh();
          } catch (e) {
            setErr(e instanceof ApiError ? e.message : "Erro");
            setBusy(false);
          }
        }}
      >
        Resgatar +{xp} XP
      </button>
      {err && <span className="text-xs text-rust">{err}</span>}
    </>
  );
}
