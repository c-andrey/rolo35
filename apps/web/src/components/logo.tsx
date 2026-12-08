export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect x="3" y="12" width="26" height="17" rx="2.5" fill="#f3e9da" />
        <g transform="rotate(-16 4 11)">
          <rect x="3" y="5" width="26" height="6" rx="1.5" fill="#f0a830" />
          <path d="M8 5 l-3 6 M14 5 l-3 6 M20 5 l-3 6 M26 5 l-3 6" stroke="#0e0c0a" strokeWidth="2.2" />
        </g>
        <circle cx="16" cy="20.5" r="4" fill="#0e0c0a" />
        <circle cx="16" cy="20.5" r="1.6" fill="#f0a830" />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight text-cream">claquete</span>
    </span>
  );
}
