// Constantes e tipos compartilhados entre web (Next.js) e app (Expo).
// Tudo aqui é puro TypeScript, sem dependências: os dois lados importam o código-fonte.

export * from "./types";
export * from "./csv";
export * from "./game";

/** Aspectos avaliados em "Notas por aspecto" (1–5 cada). Alimentam o DNA Cinéfilo. */
export const DIMENSIONS = [
  { key: "roteiro", label: "Roteiro", short: "Rot" },
  { key: "atuacao", label: "Atuação", short: "Atu" },
  { key: "direcao", label: "Direção", short: "Dir" },
  { key: "visual", label: "Fotografia", short: "Fot" },
  { key: "trilha", label: "Trilha sonora", short: "Tri" },
  { key: "ritmo", label: "Ritmo", short: "Rit" },
] as const;
export type DimensionKey = (typeof DIMENSIONS)[number]["key"];
export type Dimensions = Partial<Record<DimensionKey, number>>;

/** Humor antes de assistir — usado no diário e no "Pra hoje". genres = gêneros TMDB que combinam. */
export const MOODS_BEFORE = [
  { key: "cansado", label: "Cansado", emoji: "😴", genres: [35, 16, 10751, 10749] },
  { key: "animado", label: "Animado", emoji: "⚡", genres: [28, 12, 878, 53] },
  { key: "reflexivo", label: "Reflexivo", emoji: "🌙", genres: [18, 99, 36, 9648] },
  { key: "pra_baixo", label: "Pra baixo", emoji: "🌧️", genres: [35, 10402, 16, 10751] },
  { key: "romantico", label: "Romântico", emoji: "💘", genres: [10749, 18, 10402] },
  { key: "corajoso", label: "Querendo susto", emoji: "🔪", genres: [27, 53, 9648] },
  { key: "nostalgico", label: "Nostálgico", emoji: "📼", genres: [12, 14, 10751, 35] },
  { key: "curioso", label: "Curioso", emoji: "🧭", genres: [99, 878, 36, 14] },
] as const;
export type MoodBefore = (typeof MOODS_BEFORE)[number]["key"];

/** Como o filme te deixou — vira "impacto emocional" no perfil e na página do filme. */
export const MOODS_AFTER = [
  { key: "leve", label: "Leve", emoji: "☀️" },
  { key: "emocionado", label: "Emocionado", emoji: "🥲" },
  { key: "pensativo", label: "Pensativo", emoji: "🤔" },
  { key: "inspirado", label: "Inspirado", emoji: "✨" },
  { key: "tenso", label: "Tenso", emoji: "😬" },
  { key: "arrasado", label: "Arrasado", emoji: "💔" },
  { key: "eufórico", label: "Eufórico", emoji: "🤩" },
  { key: "indiferente", label: "Indiferente", emoji: "😐" },
] as const;
export type MoodAfter = (typeof MOODS_AFTER)[number]["key"];

/** Onde assistiu. */
export const VENUES = [
  { key: "cinema", label: "Cinema", emoji: "🎟️" },
  { key: "streaming", label: "Streaming", emoji: "📺" },
  { key: "tv", label: "TV aberta/cabo", emoji: "📡" },
  { key: "midia", label: "Mídia física", emoji: "💿" },
  { key: "festival", label: "Festival/Mostra", emoji: "🏆" },
  { key: "outro", label: "Outro", emoji: "🎬" },
] as const;

/** Tipos de Momento (nota marcada num minuto do filme). */
export const MOMENT_KINDS = [
  { key: "cena", label: "Cena", emoji: "🎬" },
  { key: "fala", label: "Fala", emoji: "💬" },
  { key: "trilha", label: "Música", emoji: "🎵" },
  { key: "detalhe", label: "Detalhe escondido", emoji: "🔎" },
  { key: "reacao", label: "Reação", emoji: "😮" },
] as const;
export type MomentKind = (typeof MOMENT_KINDS)[number]["key"];

/** Gêneros TMDB (ids estáveis) com nome em português. */
export const GENRES: Record<number, string> = {
  28: "Ação",
  12: "Aventura",
  16: "Animação",
  35: "Comédia",
  80: "Crime",
  99: "Documentário",
  18: "Drama",
  10751: "Família",
  14: "Fantasia",
  36: "História",
  27: "Terror",
  10402: "Música",
  9648: "Mistério",
  10749: "Romance",
  878: "Ficção científica",
  10770: "Filme para TV",
  53: "Thriller",
  10752: "Guerra",
  37: "Faroeste",
};

/** Continentes por país (ISO 3166-1 alfa-2) para o Passaporte. Países fora da tabela caem em "Outros". */
export const CONTINENTS = {
  "América do Sul": ["BR", "AR", "CL", "CO", "PE", "UY", "PY", "BO", "VE", "EC"],
  "América do Norte e Central": ["US", "CA", "MX", "CU", "GT", "CR", "PA", "DO", "PR", "JM", "HT"],
  Europa: [
    "GB", "FR", "DE", "IT", "ES", "PT", "IE", "NL", "BE", "LU", "CH", "AT", "SE", "NO", "DK", "FI", "IS",
    "PL", "CZ", "SK", "HU", "RO", "BG", "GR", "RS", "HR", "SI", "BA", "MK", "AL", "UA", "RU", "BY",
    "EE", "LV", "LT", "GE", "AM", "XC", "SU", "XG", "YU",
  ],
  Ásia: [
    "JP", "KR", "CN", "HK", "TW", "IN", "TH", "VN", "PH", "ID", "MY", "SG", "KH", "MN", "KP", "BD",
    "PK", "LK", "NP", "KZ", "KG", "UZ", "IR", "IQ", "IL", "PS", "LB", "SY", "JO", "SA", "AE", "QA", "TR", "AF",
  ],
  África: [
    "ZA", "NG", "EG", "MA", "DZ", "TN", "SN", "ML", "BF", "GH", "CI", "CM", "KE", "ET", "TZ", "UG", "RW",
    "CD", "AO", "MZ", "TD", "MR", "SO", "SD", "ZW", "NE", "LY",
  ],
  Oceania: ["AU", "NZ", "PG", "FJ", "WS"],
} as const;

export function continentOf(iso: string): string {
  for (const [name, list] of Object.entries(CONTINENTS)) {
    if ((list as readonly string[]).includes(iso)) return name;
  }
  return "Outros";
}

/** Emoji de bandeira a partir do ISO alfa-2 (códigos históricos como SU/XC viram 🏳️). */
export function flagEmoji(iso: string): string {
  if (!/^[A-Z]{2}$/.test(iso) || ["SU", "XC", "XG", "YU"].includes(iso)) return "🏳️";
  return String.fromCodePoint(...[...iso].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Nota interna 1–10 (meias estrelas) → texto "★★★½". */
export function starsText(rating: number | null | undefined): string {
  if (!rating) return "";
  const full = Math.floor(rating / 2);
  return "★".repeat(full) + (rating % 2 ? "½" : "");
}

export function formatRuntime(min: number | null | undefined): string {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

/** Desafios — regras avaliadas no servidor (src/server/challenges.ts). */
export const CHALLENGES = [
  { key: "volta_ao_mundo", title: "Volta ao mundo", description: "Assista filmes de 20 países diferentes.", goal: 20, icon: "🌍" },
  { key: "seis_continentes", title: "Seis continentes", description: "Um filme de cada continente habitado.", goal: 6, icon: "🧭" },
  { key: "decadas", title: "Máquina do tempo", description: "Filmes de 8 décadas diferentes.", goal: 8, icon: "⏳" },
  { key: "cinema_nacional", title: "Cinema nacional", description: "Assista 15 filmes brasileiros.", goal: 15, icon: "🇧🇷" },
  { key: "pre_1960", title: "Arqueologia", description: "10 filmes lançados antes de 1960.", goal: 10, icon: "🏺" },
  { key: "maratonista", title: "Maratonista", description: "5 filmes com mais de 3 horas.", goal: 5, icon: "🏃" },
  { key: "eclético", title: "Eclético", description: "Assista filmes de 12 gêneros.", goal: 12, icon: "🎨" },
  { key: "autor", title: "Fã de autor", description: "5 filmes do mesmo diretor.", goal: 5, icon: "🎥" },
  { key: "sala_escura", title: "Sala escura", description: "Registre 10 sessões no cinema.", goal: 10, icon: "🎟️" },
  { key: "duelista", title: "Duelista", description: "Faça 50 duelos para montar seu ranking.", goal: 50, icon: "⚔️" },
  { key: "cronista", title: "Cronista", description: "Marque 25 Momentos durante os filmes.", goal: 25, icon: "⏱️" },
  { key: "cem", title: "Centenário", description: "100 filmes no diário.", goal: 100, icon: "💯" },
] as const;
export type ChallengeKey = (typeof CHALLENGES)[number]["key"];

/** Streamings mais comuns no Brasil (ids de provedor do TMDB). */
export const BR_PROVIDERS = [
  { id: 8, name: "Netflix" },
  { id: 119, name: "Prime Video" },
  { id: 337, name: "Disney+" },
  { id: 1899, name: "Max" },
  { id: 307, name: "Globoplay" },
  { id: 350, name: "Apple TV+" },
  { id: 531, name: "Paramount+" },
  { id: 283, name: "Crunchyroll" },
  { id: 11, name: "MUBI" },
  { id: 167, name: "Claro video" },
  { id: 484, name: "Looke" },
  { id: 2061, name: "Reserva Imovision" },
] as const;

export const ELO_START = 1500;
