import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { starsText, type FilmSummary, type LogEntry } from "@claquete/shared";
import { api } from "../../src/api";
import { Avatar, C, Card, Poster, ReviewText, T, s } from "../../src/ui";

export default function Home() {
  const router = useRouter();
  const [feed, setFeed] = useState<LogEntry[]>([]);
  const [trend, setTrend] = useState<FilmSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    const [f, t, r] = await Promise.all([
      api<{ items: LogEntry[] }>("/feed").catch(() => ({ items: [] })),
      api<{ trending: FilmSummary[] }>("/films/trending").catch(() => ({ trending: [] })),
      api<{ items: LogEntry[] }>("/reviews/recent").catch(() => ({ items: [] })),
    ]);
    setFeed(f.items.length >= 5 ? f.items : [...f.items, ...r.items.filter((x) => !f.items.some((y) => y.id === x.id))]);
    setTrend(t.trending);
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return (
    <FlatList
      style={s.screen}
      data={feed}
      keyExtractor={(l) => String(l.id)}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.amber} />}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 8 }}>
          <T variant="label">Em alta</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {trend.map((f) => <Poster key={f.id} film={f} width={96} />)}
          </ScrollView>
          <Pressable onPress={() => router.push("/jogos")}><Card><T variant="h2">Jogos do dia</T><T variant="mute">Fotograma, Filmografia e Elenco: um desafio novo por dia.</T></Card></Pressable>
          <Pressable onPress={() => router.push("/cineclubes")}><Card><T variant="h2">Cineclubes</T><T variant="mute">Votem juntos no filme da noite.</T></Card></Pressable>
          <T variant="label">Da sua rede</T>
        </View>
      }
      ListEmptyComponent={<T variant="mute">Siga pessoas e registre filmes para ver atividade aqui.</T>}
      renderItem={({ item: l }) => (
        <Card style={{ flexDirection: "row", gap: 12 }}>
          <Poster film={l.film} width={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={s.row}><Avatar name={l.user.displayName} color={l.user.avatarColor} size={20} /><T style={{ fontWeight: "700" }}>{l.user.displayName}</T></View>
            <T variant="h2" style={{ fontSize: 16 }}>{l.film.title} <T variant="small">{l.film.year}</T></T>
            <T style={{ color: C.amber2 }}>{starsText(l.rating)} {l.liked ? <T style={{ color: C.rust }}>♥</T> : null}</T>
            <ReviewText log={l} lines={4} />
          </View>
        </Card>
      )}
    />
  );
}
