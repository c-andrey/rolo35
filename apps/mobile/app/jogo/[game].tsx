// Partida de um minijogo. Toda regra fica no servidor; aqui só mostra o que já foi revelado.
import { useEffect, useRef, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Share, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import type { FilmSummary } from "@claquete/shared";
import { api, ApiError } from "../../src/api";
import { Button, C, Poster, T, displayFont, s } from "../../src/ui";

type Guess = { title?: string; year?: number | null; correct: boolean; skipped?: boolean };
type View_ = {
  id: number;
  game: "fotograma" | "filmografia" | "elenco";
  mode: "daily" | "practice";
  number: number | null;
  status: "playing" | "won" | "lost";
  score: number;
  maxTries: number;
  guesses?: Guess[];
  stills?: string[];
  cast?: { position: number; name: string; character: string; photoUrl: string | null }[];
  year?: number | null;
  answer?: FilmSummary | { id: number; title: string; year: number; vote: number; found: boolean }[] | null;
  director?: { name: string; photoUrl: string | null };
  total?: number;
  timeLeft?: number;
  winAt?: number;
  found?: { id: number; title: string; year: number; vote: number }[];
};
const TITLES = { fotograma: "Fotograma", filmografia: "Filmografia", elenco: "Elenco" } as const;

export default function Jogo() {
  const { game } = useLocalSearchParams<{ game: "fotograma" | "filmografia" | "elenco" }>();
  const [v, setV] = useState<View_ | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const start = (mode: "daily" | "practice") =>
    api<View_>(`/jogos/${game}/start`, { body: { mode } }).then(setV).catch((e) => setErr(e instanceof ApiError ? e.message : "Não deu para começar"));
  useEffect(() => {
    let alive = true;
    api<View_>(`/jogos/${game}/start`, { body: { mode: "daily" } })
      .then((x) => alive && setV(x))
      .catch((e) => alive && setErr(e instanceof ApiError ? e.message : "Não deu para começar"));
    return () => {
      alive = false;
    };
  }, [game]);

  const send = async (body: { filmId?: number; text?: string; skip?: boolean }) => {
    if (!v) return null;
    try {
      const r = await api<{ view: View_; matched: { title: string } | null; xp?: { gained: number; levelUp: boolean; title: string } }>(`/jogos/partida/${v.id}/guess`, { body });
      setV(r.view);
      if (r.xp?.levelUp) Alert.alert("Subiu de nível!", r.xp.title);
      return r;
    } catch (e) {
      Alert.alert("Erro", e instanceof ApiError ? e.message : "Erro ao enviar");
      return null;
    }
  };
  const giveUp = async () => {
    if (!v) return;
    const r = await api<{ view: View_ }>(`/jogos/partida/${v.id}/finish`, { body: {} });
    setV(r.view);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: TITLES[game] ?? "Jogo" }} />
      {err && <T style={{ color: C.rust }}>{err}</T>}
      {!v ? (
        !err && <T variant="label">Preparando o desafio…</T>
      ) : (
        <>
          <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.rule, paddingBottom: 6 }}>
            <T variant="label" style={{ color: C.amber2 }}>{v.mode === "daily" ? `Desafio do dia · nº ${v.number}` : "Treino · sem XP"}</T>
            {v.status === "playing" && v.guesses && <T variant="label">{Math.min(v.maxTries, v.guesses.length + 1)} de {v.maxTries}</T>}
          </View>
          {v.stills && <Fotograma v={v} />}
          {v.cast && <Elenco v={v} />}
          {v.director && <Filmografia v={v} send={send} onTimeUp={giveUp} />}
          {v.status === "playing" && v.game !== "filmografia" && <FilmGuess send={send} />}
          {v.guesses?.map((g, i) => (
            <T key={i} variant="small" style={{ color: g.correct ? C.teal : C.mute }}>
              {i + 1}. {g.skipped ? "pulou" : `${g.title ?? "?"}${g.year ? ` (${g.year})` : ""}`} {g.correct ? "· acertou" : "×"}
            </T>
          ))}
          {v.status === "playing" ? (
            <Pressable onPress={() => Alert.alert("Desistir?", "Ver a resposta e encerrar a partida.", [{ text: "Cancelar", style: "cancel" }, { text: "Desistir", style: "destructive", onPress: giveUp }])}>
              <T variant="small" style={{ textAlign: "right" }}>Desistir e ver a resposta</T>
            </Pressable>
          ) : (
            <Result v={v} onPractice={() => start("practice")} />
          )}
        </>
      )}
    </ScrollView>
  );
}

function Fotograma({ v }: { v: View_ }) {
  const stills = v.stills!;
  const [sel, setSel] = useState(stills.length - 1);
  const [prev, setPrev] = useState(stills.length);
  if (prev !== stills.length) {
    setPrev(stills.length);
    setSel(stills.length - 1);
  }
  return (
    <View style={{ gap: 6 }}>
      <Image source={{ uri: stills[sel] }} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: C.ink3 }} />
      <View style={{ flexDirection: "row", gap: 4 }}>
        {Array.from({ length: v.maxTries }, (_, i) => (
          <Pressable key={i} disabled={i >= stills.length} onPress={() => setSel(i)} style={{ flex: 1, aspectRatio: 16 / 9, borderWidth: 1, borderColor: i === sel ? C.amber2 : C.line, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" }}>
            {i < stills.length ? <Image source={{ uri: stills[i] }} style={{ width: "100%", height: "100%" }} /> : <T variant="small">{i + 1}</T>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Elenco({ v }: { v: View_ }) {
  return (
    <View>
      {v.cast!.map((c) => (
        <View key={c.position} style={[s.row, { borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 8, gap: 12 }]}>
          <T style={{ width: 34, fontSize: 22, fontWeight: "800", color: C.amber2 }}>{c.position}º</T>
          {c.photoUrl ? <Image source={{ uri: c.photoUrl }} style={{ width: 40, height: 56, backgroundColor: C.ink3 }} /> : <View style={{ width: 40, height: 56, backgroundColor: C.ink3 }} />}
          <View style={{ flex: 1 }}>
            <T variant="h2" style={{ fontSize: 18 }}>{c.name}</T>
            {!!c.character && <T variant="small" numberOfLines={1}>como {c.character}</T>}
          </View>
        </View>
      ))}
      {v.status === "playing" && <T variant="label" style={{ marginTop: 8 }}>{v.year ? `Dica: lançado em ${v.year}` : "Cada erro revela o próximo nome"}</T>}
    </View>
  );
}

function FilmGuess({ send }: { send: (b: { filmId?: number; skip?: boolean }) => Promise<unknown> }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<FilmSummary[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      api<{ results: FilmSummary[] }>(`/films/search?q=${encodeURIComponent(q)}`).then((r) => setRes(r.results.slice(0, 6))).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  const shown = q.trim().length >= 2 ? res : [];
  return (
    <View style={{ gap: 6 }}>
      <View style={[s.row, { gap: 8 }]}>
        <TextInput value={q} onChangeText={setQ} placeholder="Qual é o filme?" placeholderTextColor={C.dim} style={[s.input, { flex: 1 }]} autoCorrect={false} />
        <Button title="Pular" kind="ghost" onPress={() => void send({ skip: true })} />
      </View>
      {shown.map((f) => (
        <Pressable
          key={f.id}
          onPress={() => {
            setQ("");
            setRes([]);
            void send({ filmId: f.id });
          }}
          style={[s.row, { borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 6 }]}
        >
          <Poster film={f} width={30} onPress={() => {}} />
          <T style={{ flex: 1 }}>{f.title} <T variant="small">{f.year}</T></T>
        </Pressable>
      ))}
    </View>
  );
}

function Filmografia({ v, send, onTimeUp }: { v: View_; send: (b: { text: string }) => Promise<{ matched: { title: string } | null } | null>; onTimeUp: () => void }) {
  const [left, setLeft] = useState(v.timeLeft ?? 0);
  const [text, setText] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const ended = useRef(false);
  const initial = useRef(v.timeLeft ?? 0);
  const playing = v.status === "playing";
  useEffect(() => {
    if (!playing) return;
    const deadline = Date.now() + initial.current * 1000;
    const t = setInterval(() => {
      const sLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(sLeft);
      if (sLeft === 0 && !ended.current) {
        ended.current = true;
        onTimeUp();
      }
    }, 250);
    return () => clearInterval(t);
  }, [playing, onTimeUp]);
  const submit = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    const r = await send({ text: t });
    setFlash(r?.matched ? `✓ ${r.matched.title}` : `× ${t}`);
  };
  const answer = Array.isArray(v.answer) ? v.answer : null;
  return (
    <View style={{ gap: 8 }}>
      <View style={[s.row, { gap: 12 }]}>
        {v.director!.photoUrl && <Image source={{ uri: v.director!.photoUrl }} style={{ width: 56, height: 80, backgroundColor: C.ink3 }} />}
        <View style={{ flex: 1 }}>
          <T variant="label">Diretor</T>
          <T variant="h2" style={{ fontSize: 24 }}>{v.director!.name}</T>
          <T variant="small">{v.total} filmes · {v.winAt} acertos para vencer</T>
        </View>
        {playing && <T style={{ fontSize: 34, fontWeight: "800", color: left <= 15 ? C.rust : C.cream }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</T>}
      </View>
      {playing && (
        <View style={[s.row, { gap: 8 }]}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={submit} blurOnSubmit={false} returnKeyType="send" autoFocus placeholder="Nome de um filme dele…" placeholderTextColor={C.dim} style={[s.input, { flex: 1 }]} autoCorrect={false} />
          <Button title="Enviar" onPress={submit} />
        </View>
      )}
      {playing && flash && <T variant="small" style={{ color: flash.startsWith("✓") ? C.teal : C.mute }}>{flash}</T>}
      <T variant="label" style={{ color: C.cream, borderBottomWidth: 1, borderBottomColor: C.rule, paddingBottom: 4 }}>Lembrou {v.found!.length} de {v.total}</T>
      {(answer ?? v.found!.map((f) => ({ ...f, found: true }))).map((f) => (
        <View key={f.id} style={[s.row, { borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 5 }]}>
          <T variant="small" style={{ width: 40 }}>{f.year}</T>
          <T style={{ flex: 1, color: f.found ? C.cream : C.mute, fontFamily: f.found ? displayFont : undefined }}>{f.found ? "✓ " : ""}{f.title}</T>
          <T variant="small">{f.vote.toFixed(1)}</T>
        </View>
      ))}
      {answer && <T variant="small">Nota média dos usuários do TMDB (0 a 10).</T>}
    </View>
  );
}

function Result({ v, onPractice }: { v: View_; onPractice: () => void }) {
  const film = v.answer && !Array.isArray(v.answer) ? v.answer : null;
  const head = `Rolo 35 · ${TITLES[v.game]}${v.number ? ` nº ${v.number}` : ""}`;
  const text = v.director
    ? `${head}\n${v.director.name}: lembrei ${v.found!.length} de ${v.total} filmes`
    : `${head}\n${v.status === "won" ? `${v.score}/${v.maxTries}` : `X/${v.maxTries}`}  ${(v.guesses ?? []).map((g) => (g.correct ? "✓" : g.skipped ? "–" : "✕")).join(" ")}`;
  return (
    <View style={{ gap: 10, borderTopWidth: 3, borderTopColor: C.rule, paddingTop: 10 }}>
      <T variant="label" style={{ color: C.amber2 }}>{v.status === "won" ? "Acertou" : v.game === "filmografia" ? "Fim do tempo" : "Não foi dessa vez"}</T>
      {film && (
        <View style={[s.row, { gap: 12 }]}>
          <Poster film={film} width={64} />
          <View style={{ flex: 1 }}>
            <T variant="h2">{film.title}</T>
            <T variant="mute">{film.year}</T>
          </View>
        </View>
      )}
      <T style={{ backgroundColor: C.ink2, padding: 10 }}>{text}</T>
      {v.mode === "daily" && <Button title="Compartilhar resultado" onPress={() => void Share.share({ message: text })} />}
      <Button title="Treinar outro (sem XP)" kind="ghost" onPress={onPractice} />
    </View>
  );
}
