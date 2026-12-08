import { useCallback, useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { MOMENT_KINDS, flagEmoji, formatRuntime, type FilmDetail, type Moment } from "@claquete/shared";
import { api } from "../../src/api";
import { Button, C, Card, Chip, Poster, T, s } from "../../src/ui";

type Resp = {
  film: FilmDetail;
  community: { average: number | null; watched: number; likes: number; moodsAfter: { mood: string; n: number }[] };
  me: { watched: boolean; inWatchlist: boolean; times: number } | null;
};

const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

export default function Filme() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [d, setD] = useState<Resp | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [shield, setShield] = useState(true);
  const load = useCallback(async () => {
    const r = await api<Resp>(`/films/${id}`);
    setD(r);
    setShield(!r.me?.watched);
    setMoments((await api<{ moments: Moment[] }>(`/films/${id}/moments`)).moments);
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  if (!d) return <View style={s.screen} />;
  const f = d.film;
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Stack.Screen options={{ title: f.title }} />
      <View style={{ flexDirection: "row", gap: 14 }}>
        <Poster film={f} width={120} onPress={() => {}} />
        <View style={{ flex: 1, gap: 4 }}>
          <T variant="title" style={{ fontSize: 24 }}>{f.title}</T>
          <T variant="mute">{f.year} · {formatRuntime(f.runtime)} · {f.countries.map(flagEmoji).join(" ")}</T>
          <T variant="small">{f.directors.map((x) => x.name).join(", ")}</T>
          <T variant="small">{f.genres.map((g) => g.name).join(" · ")}</T>
          {d.community.average ? <T style={{ color: C.amber, fontSize: 20 }}>★ {(d.community.average / 2).toFixed(1)} <T variant="small">({d.community.watched} viram)</T></T> : null}
        </View>
      </View>
      <View style={s.row}>
        <Button title={d.me?.watched ? "↻ Registrar de novo" : "✓ Assisti"} onPress={() => router.push(`/registrar/${f.id}`)} style={{ flex: 1 }} />
        <Button
          kind="ghost"
          title={d.me?.inWatchlist ? "✓ Watchlist" : "+ Watchlist"}
          onPress={async () => {
            await api(`/watchlist/${f.id}`, { method: "PUT", body: { on: !d.me?.inWatchlist } });
            load();
          }}
        />
      </View>
      {f.tagline ? <T style={{ fontStyle: "italic", color: C.amber2 }}>“{f.tagline}”</T> : null}
      <T>{f.overview}</T>
      {f.providers.length > 0 && (
        <Card>
          <T variant="label">Onde assistir</T>
          <T>{f.providers.filter((p) => p.type === "flatrate").map((p) => p.name).join(" · ") || "Aluguel/compra"}</T>
          {f.providersLink && <T style={{ color: C.teal }} onPress={() => Linking.openURL(f.providersLink!)}>ver opções →</T>}
        </Card>
      )}
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <T variant="label">Momentos ({moments.length})</T>
        <Chip label={shield ? "🛡️ revelar" : "🛡️ esconder"} on={!shield} onPress={() => setShield(!shield)} />
      </View>
      {shield ? (
        <T variant="mute">Escondidos para evitar spoiler. Toque em revelar se já viu.</T>
      ) : (
        moments.map((m) => (
          <View key={m.id} style={{ borderLeftWidth: 2, borderLeftColor: C.amber, paddingLeft: 10 }}>
            <T variant="small">{fmt(m.minute)} · {MOMENT_KINDS.find((k) => k.key === m.kind)?.emoji} · {m.user.displayName}</T>
            <T>{m.body}</T>
          </View>
        ))
      )}
      <T variant="small" style={{ marginTop: 16 }}>Dados: TMDB. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</T>
    </ScrollView>
  );
}
