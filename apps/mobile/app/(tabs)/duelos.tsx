import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import type { FilmSummary } from "@claquete/shared";
import { api } from "../../src/api";
import { Button, C, Poster, T, displayFont, s } from "../../src/ui";

type Pair = { a: FilmSummary; b: FilmSummary; totalDuels: number } | null;
type Rank = { position: number; film: FilmSummary; matches: number }[];

export default function Duelos() {
  const [pair, setPair] = useState<Pair | undefined>();
  const [rank, setRank] = useState<Rank>([]);
  const next = useCallback(async () => {
    const [p, r] = await Promise.all([api<{ pair: Pair }>("/duels/next"), api<{ ranking: Rank }>("/duels/ranking")]);
    setPair(p.pair);
    setRank(r.ranking.filter((x) => x.matches > 0).slice(0, 10));
  }, []);
  useEffect(() => {
    next();
  }, [next]);
  const choose = async (w: FilmSummary, l: FilmSummary) => {
    await api("/duels", { body: { winnerId: w.id, loserId: l.id } });
    next();
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <T variant="title">Qual você prefere?</T>
      <T variant="mute">Toque no filme que você prefere. Seu ranking nasce dessas escolhas.</T>
      {pair === undefined ? null : pair === null ? (
        <T variant="mute">Registre pelo menos 2 filmes para duelar.</T>
      ) : (
        <>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Poster film={pair.a} width={150} onPress={() => choose(pair.a, pair.b)} />
            <T style={{ color: C.amber2, fontSize: 26, fontStyle: "italic", fontFamily: displayFont }}>vs</T>
            <Poster film={pair.b} width={150} onPress={() => choose(pair.b, pair.a)} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T style={{ width: 150 }} numberOfLines={2}>{pair.a.title}</T>
            <T style={{ width: 150, textAlign: "right" }} numberOfLines={2}>{pair.b.title}</T>
          </View>
          <Button kind="ghost" title="Não sei dizer · pular" onPress={next} />
          <T variant="small">{pair.totalDuels} duelos no total</T>
        </>
      )}
      {rank.length > 0 && (
        <View style={{ gap: 6 }}>
          <T variant="label">Seu top 10</T>
          {rank.map((r, i) => (
            <View key={r.film.id} style={s.row}>
              <T style={{ width: 28, color: i < 3 ? C.amber2 : C.mute, fontSize: 20, fontFamily: displayFont }}>{i + 1}</T>
              <T>{r.film.title}</T>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
