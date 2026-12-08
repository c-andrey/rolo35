import { useState } from "react";
import { Alert, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { DIMENSIONS, MOODS_AFTER, MOODS_BEFORE, VENUES } from "@claquete/shared";
import { api, ApiError } from "../../src/api";
import { Button, C, Chip, T, s } from "../../src/ui";

export default function Registrar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [rating, setRating] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [review, setReview] = useState("");
  const [spoilers, setSpoilers] = useState(false);
  const [moodBefore, setMB] = useState<string | null>(null);
  const [moodAfter, setMA] = useState<string | null>(null);
  const [venue, setVenue] = useState<string | null>(null);
  const [dims, setDims] = useState<Record<string, number>>({});
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    try {
      const res = await api<{ xp?: { gained: number; level: number; title: string; levelUp: boolean } }>("/logs", {
        body: { filmId: Number(id), watchedOn: new Date().toLocaleDateString("en-CA"), rating, liked, review: review.trim() || null, spoilers, moodBefore, moodAfter, venue, dims },
      });
      router.back();
      // subiu de nível merece interrupção; "+XP" comum aparece no card de progresso do perfil
      if (res.xp?.levelUp) Alert.alert("Subiu de nível! 🎉", `Nível ${res.xp.level}: ${res.xp.title}`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro");
    }
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <T variant="label">Nota</T>
      <View style={s.row}>
        {[2, 4, 6, 8, 10].map((v) => (
          <Pressable key={v} onPress={() => setRating(rating === v ? v - 1 : rating === v - 1 ? null : v)} hitSlop={6}>
            <Text style={{ fontSize: 38, color: (rating ?? 0) >= v ? C.amber : (rating ?? 0) === v - 1 ? C.amber2 : C.ink3 }}>{(rating ?? 0) === v - 1 ? "⯪" : "★"}</Text>
          </Pressable>
        ))}
        <T variant="mute">{rating ? (rating / 2).toString().replace(".", ",") : "—"}</T>
      </View>
      <T variant="small">Toque de novo na mesma estrela para meia estrela.</T>
      <Chip label={liked ? "♥ Amei" : "♡ Amei"} on={liked} onPress={() => setLiked(!liked)} />
      <T variant="label">Como você chegou?</T>
      <View style={s.wrap}>{MOODS_BEFORE.map((m) => <Chip key={m.key} label={`${m.emoji} ${m.label}`} on={moodBefore === m.key} onPress={() => setMB(moodBefore === m.key ? null : m.key)} />)}</View>
      <T variant="label">Como saiu?</T>
      <View style={s.wrap}>{MOODS_AFTER.map((m) => <Chip key={m.key} label={`${m.emoji} ${m.label}`} on={moodAfter === m.key} onPress={() => setMA(moodAfter === m.key ? null : m.key)} />)}</View>
      <TextInput value={review} onChangeText={setReview} multiline placeholder="Resenha (opcional)" placeholderTextColor={C.dim} style={[s.input, { minHeight: 110, textAlignVertical: "top" }]} />
      {review.length > 0 && <View style={s.row}><Switch value={spoilers} onValueChange={setSpoilers} /><T>Contém spoilers</T></View>}
      <T variant="label">Notas por aspecto</T>
      {DIMENSIONS.map((d) => (
        <View key={d.key} style={[s.row, { justifyContent: "space-between" }]}>
          <T variant="mute">{d.label}</T>
          <View style={s.row}>
            {[1, 2, 3, 4, 5].map((v) => (
              <Pressable key={v} hitSlop={4} onPress={() => setDims({ ...dims, [d.key]: v })} style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: (dims[d.key] ?? 0) >= v ? C.amber : C.line, backgroundColor: (dims[d.key] ?? 0) >= v ? C.amber : "transparent" }} />
            ))}
          </View>
        </View>
      ))}
      <T variant="label">Onde assistiu</T>
      <View style={s.wrap}>{VENUES.map((v) => <Chip key={v.key} label={`${v.emoji} ${v.label}`} on={venue === v.key} onPress={() => setVenue(venue === v.key ? null : v.key)} />)}</View>
      {err && <T style={{ color: C.rust }}>{err}</T>}
      <Button title="Salvar no diário" onPress={save} />
    </ScrollView>
  );
}
