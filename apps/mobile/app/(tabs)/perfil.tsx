import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { flagEmoji } from "@claquete/shared";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { Avatar, Button, C, Card, T, s } from "../../src/ui";

type Stats = { films: number; thisYear: number; hours: number; followers: number; following: number };
type Dna = { archetype: { title: string; description: string }; genres: { name: string; count: number }[]; averageRating: number | null };
type Progress = {
  level: { level: number; title: string; xp: number; next: number; progress: number; nextTitle?: string };
  weekXp: number;
  streak: { weeks: number; best: number; atRisk: boolean; safeThisWeek: boolean };
  missions: { key: string; title: string; description: string; icon: string; value: number; goal: number; done: boolean; claimed: boolean; xp: number }[];
};
type Ch = { key: string; title: string; icon: string; value: number; goal: number; done: boolean };

function Bar({ value, color = C.amber2 }: { value: number; color?: string }) {
  return (
    <View style={{ height: 8, backgroundColor: C.ink3, borderRadius: 4, overflow: "hidden" }}>
      <View style={{ height: 8, borderRadius: 4, width: `${Math.round(Math.min(1, value) * 100)}%`, backgroundColor: color }} />
    </View>
  );
}

/** Nível, sequência semanal e missões da semana (mesma regra da web: /api/v1/me/progress). */
function ProgressCard({ p, onClaim }: { p: Progress; onClaim: (key: string) => void }) {
  const { level, streak } = p;
  return (
    <Card>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <View style={{ flex: 1 }}>
          <T variant="label">Nível {level.level}</T>
          <T variant="h2" style={{ color: C.amber2 }}>{level.title}</T>
        </View>
        <View style={{ alignItems: "center", backgroundColor: streak.atRisk ? "#ef4f5a33" : C.ink3, borderRadius: 12, padding: 8, minWidth: 64 }}>
          <T variant="h2">{streak.weeks}</T>
          <T variant="small">{streak.weeks === 1 ? "semana" : "semanas"}</T>
        </View>
      </View>
      <Bar value={level.progress} />
      <T variant="small">
        {level.xp} XP · faltam {level.next - level.xp}{level.nextTitle ? ` para ${level.nextTitle}` : ""} · {p.weekXp} nesta semana
      </T>
      {streak.atRisk && <T variant="small" style={{ color: C.rust }}>Registre um filme até domingo para manter a sequência.</T>}
      <T variant="label" style={{ marginTop: 8 }}>Missões da semana</T>
      {p.missions.map((m) => (
        <View key={m.key} style={{ gap: 4, opacity: m.claimed ? 0.6 : 1 }}>
          <View style={[s.row, { justifyContent: "space-between" }]}>
            <T style={{ flex: 1 }}>{m.icon} {m.description}</T>
            {m.claimed ? <T variant="small" style={{ color: C.teal }}>✓</T> : <T variant="small">{m.value}/{m.goal}</T>}
          </View>
          <Bar value={m.value / m.goal} color={m.claimed ? C.teal : C.amber2} />
          {m.done && !m.claimed && <Button title={`Resgatar +${m.xp} XP`} onPress={() => onClaim(m.key)} />}
        </View>
      ))}
    </Card>
  );
}

export default function Perfil() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [dna, setDna] = useState<Dna | null>(null);
  const [countries, setCountries] = useState<{ iso: string; count: number }[]>([]);
  const [ch, setCh] = useState<Ch[]>([]);
  const [prog, setProg] = useState<Progress | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const h = user.handle;
    const [p, d, pp, c, g] = await Promise.all([
      api<{ stats: Stats }>(`/users/${h}`),
      api<Dna>(`/users/${h}/dna`),
      api<{ countries: { iso: string; count: number }[] }>(`/users/${h}/passport`),
      api<{ challenges: Ch[] }>(`/users/${h}/challenges`),
      api<Progress>("/me/progress"),
    ]);
    setProg(g);
    setStats(p.stats);
    setDna(d);
    setCountries(pp.countries);
    setCh(c.challenges);
    setLoading(false);
  }, [user]);
  useEffect(() => {
    load();
  }, [load]);
  if (!user) return null;
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.amber} />}>
      <View style={s.row}>
        <Avatar name={user.displayName} color={user.avatarColor} size={64} />
        <View><T variant="title" style={{ fontSize: 26 }}>{user.displayName}</T><T variant="mute">@{user.handle}</T></View>
      </View>
      {stats && (
        <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
          {[[stats.films, "filmes"], [stats.thisYear, "este ano"], [stats.hours, "horas"], [stats.followers, "seguidores"]].map(([v, l]) => (
            <View key={String(l)} style={{ alignItems: "center" }}><T variant="h2">{v}</T><T variant="small">{l}</T></View>
          ))}
        </View>
      )}
      {prog && <ProgressCard p={prog} onClaim={async (key) => setProg(await api<Progress>(`/me/missions/${key}`, { body: {} }))} />}
      {dna && (
        <Card>
          <T variant="label">DNA cinéfilo</T>
          <T variant="h2" style={{ color: C.amber2 }}>{dna.archetype.title}</T>
          <T variant="mute">{dna.archetype.description}</T>
          <T variant="small">{dna.genres.slice(0, 4).map((g) => `${g.name} (${g.count})`).join(" · ")}</T>
        </Card>
      )}
      {countries.length > 0 && (
        <Card>
          <T variant="label">Passaporte · {countries.length} países</T>
          <T style={{ fontSize: 26, lineHeight: 34 }}>{countries.map((c) => flagEmoji(c.iso)).join(" ")}</T>
        </Card>
      )}
      <T variant="label">Desafios</T>
      {ch.map((c) => (
        <View key={c.key} style={{ gap: 4 }}>
          <View style={[s.row, { justifyContent: "space-between" }]}><T>{c.icon} {c.title}</T><T variant="small">{c.value}/{c.goal}</T></View>
          <View style={{ height: 4, backgroundColor: C.ink3, borderRadius: 2 }}><View style={{ height: 4, borderRadius: 2, width: `${(c.value / c.goal) * 100}%`, backgroundColor: c.done ? C.teal : C.amber }} /></View>
        </View>
      ))}
      <Button kind="ghost" title="Sair" onPress={logout} />
    </ScrollView>
  );
}
