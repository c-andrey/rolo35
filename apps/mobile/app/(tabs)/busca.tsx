import { useEffect, useState } from "react";
import { FlatList, TextInput, View } from "react-native";
import type { FilmSummary } from "@claquete/shared";
import { api } from "../../src/api";
import { C, Poster, T, s } from "../../src/ui";

export default function Busca() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<FilmSummary[]>([]);
  useEffect(() => {
    const t = setTimeout(async () => {
      const r = q.trim().length >= 2 ? await api<{ results: FilmSummary[] }>(`/films/search?q=${encodeURIComponent(q)}`) : await api<{ trending: FilmSummary[] }>("/films/trending").then((x) => ({ results: x.trending }));
      setResults(r.results);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <View style={s.screen}>
      <View style={{ padding: 16, paddingBottom: 8 }}>
        <TextInput value={q} onChangeText={setQ} placeholder="Buscar filme ou diretor" placeholderTextColor={C.dim} style={s.input} autoCorrect={false} />
      </View>
      <FlatList
        data={results}
        numColumns={3}
        keyExtractor={(f) => String(f.id)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        columnWrapperStyle={{ gap: 12 }}
        ListEmptyComponent={<T variant="mute">Nada encontrado.</T>}
        renderItem={({ item }) => <View style={{ flex: 1 / 3 }}><Poster film={item} width={105} /></View>}
      />
    </View>
  );
}
