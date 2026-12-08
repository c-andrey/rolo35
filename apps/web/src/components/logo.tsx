// Marca do Rolo 35: um rolo de filme 35 mm desenrolando, sob o facho do projetor.
// O mesmo desenho está em app/icon.svg e nos ícones do app (apps/mobile/assets).
// `spin` gira o rolo (subiu de nível, sorteio pronto).
export function Mark({ size = 30, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="r35-beam" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#1b1a2a" />
      <path d="M64 0 L64 12 L10 64 L0 64 L0 50 Z" fill="url(#r35-beam)" />
      <path d="M29 43 H60 V51 H29 Z" fill="#ffc247" /><rect x="41.7" y="45" width="2.6" height="2.4" rx=".6" fill="#0a0a12" /><rect x="48.7" y="45" width="2.6" height="2.4" rx=".6" fill="#0a0a12" /><rect x="55.7" y="45" width="2.6" height="2.4" rx=".6" fill="#0a0a12" />
      <g className={spin ? "reel-spin" : undefined}>
        <circle cx="29" cy="29" r="21" fill="#ffc247" /><circle cx="29" cy="29" r="18" fill="none" stroke="#0a0a12" strokeOpacity=".18" strokeWidth="1.2" /><circle cx="29.0" cy="17.5" r="5.4" fill="#0a0a12" /><circle cx="39.9" cy="25.4" r="5.4" fill="#0a0a12" /><circle cx="35.8" cy="38.3" r="5.4" fill="#0a0a12" /><circle cx="22.2" cy="38.3" r="5.4" fill="#0a0a12" /><circle cx="18.1" cy="25.4" r="5.4" fill="#0a0a12" /><circle cx="29" cy="29" r="3.4" fill="#0a0a12" />
      </g>
    </svg>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Mark size={size} />
      <span className="font-display text-[1.35rem] font-extrabold tracking-tight text-cream">
        rolo<span className="text-amber"> 35</span>
      </span>
    </span>
  );
}
