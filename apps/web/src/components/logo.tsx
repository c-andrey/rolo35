// Marca do Escurinho: dois olhos brilhando no escuro, sob o facho do projetor.
// O mesmo desenho está em app/icon.svg e nos ícones do app (apps/mobile/assets).
export function Mark({ size = 30, mood = "open" }: { size?: number; mood?: "open" | "wide" | "closed" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="esc-beam" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#1b1a2a" />
      <path d="M64 0 L64 12 L10 64 L0 64 L0 50 Z" fill="url(#esc-beam)" />
      {mood === "closed" ? (
        <g stroke="#ffc247" strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M14 38 q6 6 12 0" />
          <path d="M38 38 q6 6 12 0" />
        </g>
      ) : (
        <g>
          <ellipse cx="20" cy="37" rx="8" ry={mood === "wide" ? 12 : 10} fill="#ffc247" />
          <ellipse cx="44" cy="37" rx="8" ry={mood === "wide" ? 12 : 10} fill="#ffc247" />
          <circle cx="22" cy="33" r="3.6" fill="#0a0a12" />
          <circle cx="46" cy="33" r="3.6" fill="#0a0a12" />
        </g>
      )}
    </svg>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Mark size={size} />
      <span className="font-display text-[1.35rem] font-extrabold tracking-tight text-cream">
        escurinho
      </span>
    </span>
  );
}
