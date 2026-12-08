import { useCallback, useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { api, ApiError } from "../src/api";
import { Button, C, Card, T, s } from "../src/ui";

type Club = { id: number; name: string; members: number; nextSession: { title: string } | null };

export default function Cineclubes() {
  const router = useRouter();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useFocusEffect(useCallback(() => { api<{ clubs: Club[] }>("/clubs").then((r) => setClubs(r.clubs)); }, []));
  const go = async (fn: () => Promise<{ id: number }>) => {
    setErr(null);
    try {
      const { id } = await fn();
      router.push(`/cineclube/${id}`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro");
    }
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Stack.Screen options={{ title: "Cineclubes" }} />
      {clubs.map((c) => (
        <Pressable key={c.id} onPress={() => router.push(`/cineclube/${c.id}`)}>
          <Card><T variant="h2">{c.name}</T><T variant="small">{c.members} membros{c.nextSession ? ` · ${c.nextSession.title}` : ""}</T></Card>
        </Pressable>
      ))}
      <T variant="label">Criar</T>
      <View style={s.row}><TextInput value={name} onChangeText={setName} placeholder="Nome do cineclube" placeholderTextColor={C.dim} style={[s.input, { flex: 1 }]} /><Button title="Criar" onPress={() => go(() => api("/clubs", { body: { name } }))} /></View>
      <T variant="label">Entrar com convite</T>
      <View style={s.row}><TextInput value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="CÓDIGO" placeholderTextColor={C.dim} style={[s.input, { flex: 1 }]} /><Button kind="ghost" title="Entrar" onPress={() => go(() => api("/clubs/join", { body: { code } }))} /></View>
      {err && <T style={{ color: C.rust }}>{err}</T>}
    </ScrollView>
  );
}
