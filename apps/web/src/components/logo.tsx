// Marca do Rolo 35 (identidade "revista de cinema"): o nome em Bodoni e o "35" num quadrado vermelho,
// como o número de uma edição. `Mark` é só o quadrado (favicon, ícone do app, selos de progresso);
// o mesmo desenho está em app/icon.png e em apps/mobile/assets (gerados com a Archivo).
// `spin` (nome antigo) agora faz o selo pulsar: subiu de nível, missão pronta.
export function Mark({ size = 30, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={spin ? "animate-pulse" : undefined}>
      <rect width="64" height="64" fill="#c4271a" />
      <text x="32" y="47" textAnchor="middle" fill="#f7f4ec" fontFamily="var(--font-archivo), Arial Narrow, sans-serif" fontWeight="800" fontSize="38" style={{ fontStretch: "62%" }} letterSpacing="-1">
        35
      </text>
    </svg>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className="inline-flex items-start gap-1.5 leading-none">
      <span className={`font-display font-extrabold tracking-tight text-cream ${big ? "text-6xl" : "text-[1.9rem]"}`}>Rolo</span>
      <span
        className={`bg-[#c4271a] font-sans font-extrabold leading-none text-[#f7f4ec] ${big ? "mt-1.5 px-1.5 pb-1 pt-1.5 text-2xl" : "mt-0.5 px-1 pb-0.5 pt-1 text-[0.85rem]"}`}
        style={{ fontStretch: "62%" }}
      >
        35
      </span>
    </span>
  );
}
