// Gamificação do Rolo 35: XP derivado do que a pessoa já faz (sem contador inflável),
// níveis com nomes de cinema, sequência SEMANAL (ninguém vê filme todo dia) e missões da semana.
// Regras de pontos e limites diários ficam aqui para web, app e servidor mostrarem o mesmo texto.

export const XP_RULES = [
  { key: "log", label: "Filme registrado", xp: 10, note: "até 10 por dia" },
  { key: "review", label: "Resenha com 80+ caracteres", xp: 15 },
  { key: "dims", label: "Nota por aspecto (3+ aspectos)", xp: 5 },
  { key: "mood", label: "Contar como o filme te deixou", xp: 2 },
  { key: "moment", label: "Momento marcado", xp: 4, note: "até 10 por dia" },
  { key: "duel", label: "Duelo", xp: 1, note: "até 40 por dia" },
  { key: "list", label: "Lista com 3+ filmes", xp: 10 },
  { key: "like", label: "Curtida recebida", xp: 2 },
  { key: "mission", label: "Missão da semana", xp: 50 },
  { key: "game", label: "Jogo do dia vencido", xp: 10, note: "Fotograma, Filmografia e Elenco" },
  { key: "challenge", label: "Desafio concluído", xp: 100 },
] as const;
export type XpSource = (typeof XP_RULES)[number]["key"];

export const LEVELS = [
  { min: 0, title: "Figurante" },
  { min: 60, title: "Plateia" },
  { min: 150, title: "Frequentador" },
  { min: 300, title: "Pipoqueiro" },
  { min: 500, title: "Cinéfilo" },
  { min: 800, title: "Crítico de bolso" },
  { min: 1200, title: "Programador de mostra" },
  { min: 1700, title: "Curador" },
  { min: 2400, title: "Projecionista" },
  { min: 3300, title: "Lenda da tela" },
] as const;

/** Nível a partir do XP. Depois do 10, cada 1000 XP vira uma "estrela" de lenda. */
export function levelFor(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i++;
  const cur = LEVELS[i];
  if (i === LEVELS.length - 1) {
    const extra = Math.floor((xp - cur.min) / 1000);
    const base = cur.min + extra * 1000;
    return { level: i + 1 + extra, title: extra ? `${cur.title} ${"★".repeat(Math.min(extra, 5))}` : cur.title, xp, floor: base, next: base + 1000, progress: (xp - base) / 1000 };
  }
  const next = LEVELS[i + 1].min;
  return { level: i + 1, title: cur.title, xp, floor: cur.min, next, nextTitle: LEVELS[i + 1].title, progress: (xp - cur.min) / (next - cur.min) };
}
export type LevelInfo = ReturnType<typeof levelFor>;

/** Missões semanais (as mesmas para todo mundo; 3 sorteadas por semana de forma determinística). */
export const MISSIONS = [
  { key: "tres_filmes", title: "Três sessões", description: "Registre 3 filmes nesta semana.", goal: 3, icon: "🎞️" },
  { key: "resenha", title: "Crítico da semana", description: "Escreva uma resenha com pelo menos 80 caracteres.", goal: 1, icon: "✍️" },
  { key: "duelos", title: "Arena", description: "Faça 15 duelos.", goal: 15, icon: "⚔️" },
  { key: "momentos", title: "Cronista", description: "Marque 3 Momentos em filmes.", goal: 3, icon: "⏱️" },
  { key: "classico", title: "Volta no tempo", description: "Veja um filme lançado antes de 1980.", goal: 1, icon: "📼" },
  { key: "nacional", title: "Prata da casa", description: "Veja um filme brasileiro.", goal: 1, icon: "🇧🇷" },
  { key: "fora_eua", title: "Passaporte carimbado", description: "Veja um filme que não seja dos EUA.", goal: 1, icon: "🧳" },
  { key: "aspectos", title: "Olhar técnico", description: "Avalie 2 filmes por aspecto (3+ aspectos).", goal: 2, icon: "🎚️" },
  { key: "cinema", title: "Sala escura", description: "Registre uma sessão no cinema.", goal: 1, icon: "🎟️" },
  { key: "curtir", title: "Boa plateia", description: "Curta 3 resenhas de outras pessoas.", goal: 3, icon: "❤️" },
  { key: "lista", title: "Curadoria", description: "Crie uma lista com pelo menos 3 filmes.", goal: 1, icon: "📋" },
  { key: "humor", title: "Termômetro", description: "Conte como 3 filmes te deixaram.", goal: 3, icon: "🌡️" },
] as const;
export type MissionKey = (typeof MISSIONS)[number]["key"];

/** Semana ISO (segunda a domingo) como "2026-W50", a partir de uma data YYYY-MM-DD. */
export function isoWeek(ymd: string): string {
  const d = new Date(ymd + "T12:00:00Z");
  const day = (d.getUTCDay() + 6) % 7; // 0 = segunda
  d.setUTCDate(d.getUTCDate() - day + 3); // quinta da mesma semana
  const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - jan1) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** As 3 missões da semana: embaralha a lista com a semana como semente (sem repetir na semana). */
export function missionsForWeek(week: string): (typeof MISSIONS)[number][] {
  let h = 2166136261;
  for (const c of week) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const idx = MISSIONS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, 3).map((i) => MISSIONS[i]);
}
