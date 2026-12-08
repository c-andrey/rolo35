import { useState } from "react";
import { ScrollView, View } from "react-native";
import { MOODS_BEFORE, type FilmSummary } from "@claquete/shared";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { Button, Chip, Poster, T, s } from "../../src/ui";

type R = { fromWatchlist: { film: FilmSummary; why: string }[]; discovered: { film: FilmSummary; why: string }[] };

export default function PraHoje() {
  const { user } = useAuth();
  const [mood, setMood] = useState<string | null>(null);
  const [max, setMax] = useState(0);
  const [mine, setMine] = useState(false);
  const [res, setRes] = useState<R | null>(null);
  const go = async () => {
    const q = new URLSearchParams({ ...(mood ? { mood } : {}), ...(max ? { max: String(max) } : {}), ...(mine ? { mine: "1" } : {}) });
    setRes(await api<R>(`/tonight?${q}`));
  };
  const grid = (items: R["fromWatchlist"]) => (
    <View style={s.wrap}>{items.map((i) => <View key={i.film.id} style={{ width: 105, gap: 4 }}><Poster film={i.film} width={105} /><T variant="small" numberOfLines={3}>{i.why}</T></View>)}</View>
  );
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <T variant="title">O que ver agora?</T>
      <T variant="label">Como você está?</T>
      <View style={s.wrap}>{MOODS_BEFORE.map((m) => <Chip key={m.key} label={`${m.emoji} ${m.label}`} on={mood === m.key} onPress={() => setMood(mood === m.key ? null : m.key)} />)}</View>
      <T variant="label">Tempo disponível</T>
      <View style={s.wrap}>{[[90, "1h30"], [120, "2h"], [150, "2h30"], [0, "Sem pressa"]].map(([v, l]) => <Chip key={v} label={String(l)} on={max === v} onPress={() => setMax(Number(v))} />)}</View>
      {user && user.providers.length > 0 && <Chip label="Só nos meus streamings" on={mine} onPress={() => setMine(!mine)} />}
      <Button title="🎬 Sugerir filmes" onPress={go} />
      {res && (
        <>
          <T variant="label">Da sua watchlist</T>
          {res.fromWatchlist.length ? grid(res.fromWatchlist) : <T variant="mute">Nada da watchlist combina agora.</T>}
          <T variant="label">Descobertas</T>
          {grid(res.discovered)}
        </>
      )}
    </ScrollView>
  );
}
