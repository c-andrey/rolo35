import { useCallback, useState } from "react";
import { ScrollView, Share, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import type { FilmSummary } from "@claquete/shared";
import { api } from "../../src/api";
import { Button, C, Card, Chip, Poster, T, s } from "../../src/ui";

type Session = { id: number; title: string; status: string; winner: FilmSummary | null; options: { film: FilmSummary; votes: number; mine: boolean }[] };
type Club = { name: string; inviteCode: string; members: { id: string }[]; sessions: Session[]; suggestions: { film: FilmSummary; wanted: number }[] };

export default function Clube() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [c, setC] = useState<Club | null>(null);
  const load = useCallback(() => { api<{ club: Club }>(`/clubs/${id}`).then((r) => setC(r.club)); }, [id]);
  useFocusEffect(load);
  if (!c) return <View style={s.screen} />;
  const open = c.sessions.find((x) => x.status === "voting");
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Stack.Screen options={{ title: c.name }} />
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <T variant="mute">{c.members.length} membros</T>
        <Chip label={`Convite: ${c.inviteCode}`} onPress={() => Share.share({ message: `Entra no meu cineclube no Escurinho! Código: ${c.inviteCode}` })} />
      </View>
      {!open && <Button title="Abrir votação" onPress={async () => { await api(`/clubs/${id}/sessions`, { body: { title: "Próxima sessão" } }); load(); }} />}
      {c.sessions.map((ss) => (
        <Card key={ss.id}>
          <T variant="h2">{ss.title}</T>
          <T variant="small">{ss.status === "voting" ? "votação aberta" : ss.status === "decided" ? "escolhido" : "realizada"}</T>
          {ss.winner && <View style={s.row}><Poster film={ss.winner} width={60} /><T variant="h2" style={{ color: C.amber2 }}>{ss.winner.title}</T></View>}
          {ss.status === "voting" && (
            <>
              <View style={s.wrap}>
                {ss.options.map((o) => (
                  <View key={o.film.id} style={{ width: 96, gap: 4 }}>
                    <Poster film={o.film} width={96} />
                    <Chip label={`${o.mine ? "✓ " : ""}${o.votes} votos`} on={o.mine} onPress={async () => { await api(`/club-sessions/${ss.id}/vote`, { body: { filmId: o.film.id, on: !o.mine } }); load(); }} />
                  </View>
                ))}
              </View>
              {ss.options.length > 0 && <Button title="Encerrar votação" onPress={async () => { await api(`/club-sessions/${ss.id}/close`, { body: {} }); load(); }} />}
            </>
          )}
        </Card>
      ))}
      {c.suggestions.length > 0 && (
        <>
          <T variant="label">Sugestões do grupo</T>
          <View style={s.wrap}>
            {c.suggestions.map((sg) => (
              <View key={sg.film.id} style={{ width: 96, gap: 4 }}>
                <Poster film={sg.film} width={96} />
                <T variant="small">{sg.wanted} querem ver</T>
                {open && <Chip label="+ propor" onPress={async () => { await api(`/club-sessions/${open.id}/propose`, { body: { filmId: sg.film.id } }); load(); }} />}
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
