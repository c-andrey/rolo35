"use client";
// "+17 XP" depois de registrar, e comemoração quando sobe de nível. Qualquer componente chama celebrate(gain).
import { useEffect, useState } from "react";
import Link from "next/link";
import { Mark } from "./logo";

export type XpGain = { gained: number; level: number; title: string; levelUp: boolean };

export function celebrate(gain: XpGain | undefined) {
  if (gain && (gain.gained > 0 || gain.levelUp)) window.dispatchEvent(new CustomEvent<XpGain>("esc:xp", { detail: gain }));
}

export function XpToaster() {
  const [g, setG] = useState<(XpGain & { key: number }) | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const detail = (e as CustomEvent<XpGain>).detail;
      setG({ ...detail, key: Date.now() });
      clearTimeout(t);
      t = setTimeout(() => setG(null), detail.levelUp ? 6000 : 3200);
    };
    window.addEventListener("esc:xp", on);
    return () => {
      window.removeEventListener("esc:xp", on);
      clearTimeout(t);
    };
  }, []);
  if (!g) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <div key={g.key} className="xp-pop pointer-events-auto flex items-center gap-3 rounded-2xl border border-amber/40 bg-ink-2/95 px-4 py-3 shadow-2xl backdrop-blur">
        <Mark size={40} mood={g.levelUp ? "wide" : "open"} />
        {g.levelUp ? (
          <div>
            <p className="font-display text-lg font-extrabold text-amber-2">Subiu de nível!</p>
            <p className="text-sm text-mute">
              Nível {g.level} · <b className="text-cream">{g.title}</b> ·{" "}
              <Link href="/progresso" className="text-amber-2 underline">ver progresso</Link>
            </p>
          </div>
        ) : (
          <p className="font-display text-xl font-extrabold text-amber-2">+{g.gained} XP</p>
        )}
      </div>
    </div>
  );
}
