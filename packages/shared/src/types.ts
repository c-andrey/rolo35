// Formas dos objetos trocados pela API /api/v1 (web e app consomem as mesmas).

export interface FilmSummary {
  id: number; // id do TMDB
  title: string;
  year: number | null;
  posterPath: string | null;
  posterUrl: string | null; // URL pronta (TMDB) ou null → o cliente desenha o pôster gerado
}

export interface Person {
  id: number;
  name: string;
  character?: string;
  job?: string;
  profilePath?: string | null;
}

export interface Provider {
  id: number;
  name: string;
  logoPath: string | null;
  type: "flatrate" | "rent" | "buy" | "free" | "ads";
}

export interface FilmDetail extends FilmSummary {
  originalTitle: string;
  overview: string;
  tagline: string | null;
  runtime: number | null;
  releaseDate: string | null;
  backdropUrl: string | null;
  genres: { id: number; name: string }[];
  countries: string[]; // ISO alfa-2
  languages: string[];
  directors: Person[];
  cast: Person[];
  voteAverage: number | null;
  trailerKey: string | null; // YouTube
  providers: Provider[];
  providersLink: string | null;
}

export interface UserPublic {
  id: string;
  handle: string;
  displayName: string;
  bio: string | null;
  avatarColor: string;
}

export interface Me extends UserPublic {
  email: string;
  role: "user" | "admin";
  providers: number[];
}

export interface LogEntry {
  id: number;
  user: UserPublic;
  film: FilmSummary;
  watchedOn: string; // YYYY-MM-DD
  rating: number | null; // 1..10
  liked: boolean;
  rewatch: boolean;
  review: string | null;
  /** true = mostrar escondido ("toque para ler"). */
  spoilers: boolean;
  /** Por que está escondido: o autor marcou, a IA detectou, ou a análise ainda está rodando. */
  spoilerBy: "author" | "ai" | "community" | "pending" | null;
  /** Motivo da IA, sem revelar o spoiler (ex.: "Revela o final."). */
  spoilerReason: string | null;
  moodBefore: string | null;
  moodAfter: string | null;
  dims: Record<string, number>;
  venue: string | null;
  likes: number;
  likedByMe: boolean;
  comments: number;
  createdAt: string;
}

export interface Moment {
  id: number;
  user: UserPublic;
  filmId: number;
  minute: number;
  kind: string;
  body: string;
  createdAt: string;
}

export interface ApiError {
  error: string;
  details?: unknown;
}
