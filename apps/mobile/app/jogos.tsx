// Hub dos minijogos (mesma API da web: /api/v1/jogos).
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "../src/api";
import { C, T, displayFont, s } from "../src/ui";

type Hub = {
  number: number;
  available: boolean;
  games: { key: string; title: string; tagline: string; rules: string; today: { status: string; score: number } | null; players: number }[];
};

export default function Jogos() {
  const router = useRouter();
  const [hub, setHub] = useState<Hub | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    api<Hub>("/jogos").then(setHub).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useFocusEffect(load);
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.amber2} />}>
      <T variant="label" style={{ color: C.amber2 }}>Jogos do dia{hub ? ` · nº ${hub.number}` : ""}</T>
      <T variant="title">Três desafios, todo dia.</T>
      <T variant="mute">O mesmo desafio para todo mundo. Vencer vale XP; depois dá para treinar à vontade.</T>
      {hub?.games.map((g, i) => (
        <Pressable key={g.key} onPress={() => router.push(`/jogo/${g.key}`)} style={{ borderTopWidth: 3, borderTopColor: C.rule, paddingTop: 10, gap: 4 }}>
          <T style={{ fontFamily: displayFont, fontSize: 28, color: C.amber2 }}>{String(i + 1).padStart(2, "0")}</T>
          <T variant="h2" style={{ fontSize: 26 }}>{g.title}</T>
          <T>{g.tagline}</T>
          <T variant="small">{g.rules}</T>
          <T variant="label" style={{ marginTop: 6 }}>
            {g.today ? (g.today.status === "playing" ? "Em andamento · continuar" : "Feito hoje · ver resultado") : "Jogar o desafio de hoje"}
          </T>
        </Pressable>
      ))}
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}
