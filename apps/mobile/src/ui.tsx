// Peças visuais do app — mesma identidade "revista de cinema" da web: papel, tinta preta e um vermelho.
// Segue o tema do sistema (claro = papel, escuro = papel preto), lido na abertura do app.
import { useState } from "react";
import { Alert, Appearance, Image, Platform, Pressable, StyleSheet, Text, View, type TextProps, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import type { FilmSummary } from "@claquete/shared";
import { api, ApiError } from "./api";
import { useAuth } from "./auth";

// Papéis (mesmos nomes da web): ink = fundo, cream = texto, amber = ação principal, amber2 = vermelho de destaque.
const LIGHT = {
  ink: "#f7f4ec",
  ink2: "#f1ede3",
  ink3: "#e7e1d3",
  line: "#d6cebd",
  rule: "#141414",
  cream: "#141414",
  mute: "#5e5a53",
  dim: "#8a8479",
  amber: "#141414",
  onAmber: "#f7f4ec",
  amber2: "#c4271a",
  rust: "#c4271a",
  teal: "#1d6a50",
  plum: "#54469a",
};
const DARK: typeof LIGHT = {
  ink: "#121110",
  ink2: "#1a1917",
  ink3: "#262420",
  line: "#3a3731",
  rule: "#efeadf",
  cream: "#efeadf",
  mute: "#aaa398",
  dim: "#7d776d",
  amber: "#efeadf",
  onAmber: "#121110",
  amber2: "#f0503f",
  rust: "#f0503f",
  teal: "#5cc2a0",
  plum: "#a89af0",
};
export const isDark = Appearance.getColorScheme() === "dark";
export const C = isDark ? DARK : LIGHT;
export const RED = "#c4271a";

// Bodoni de sistema no iOS (Didot); serifa padrão no Android.
export const displayFont = Platform.select({ ios: "Didot", android: "serif", default: "serif" });
export const serif = { fontFamily: displayFont, fontWeight: "700" as const, letterSpacing: -0.3 };

export function T({ style, variant = "body", ...p }: TextProps & { variant?: "body" | "title" | "h2" | "label" | "mute" | "small" }) {
  return <Text {...p} style={[s[variant], style]} />;
}

export function Poster({ film, width = 100, onPress }: { film: FilmSummary; width?: number; onPress?: () => void }) {
  const router = useRouter();
  return (
    <Pressable onPress={onPress ?? (() => router.push(`/filme/${film.id}`))} style={{ width }}>
      <View style={[s.poster, { width, height: width * 1.5, backgroundColor: C.ink3 }]}>
        {film.posterUrl ? (
          <Image source={{ uri: film.posterUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={{ flex: 1, justifyContent: "space-between", padding: 8 }}>
            <T variant="small" style={{ color: C.amber2, fontWeight: "700" }}>{film.year ?? ""}</T>
            <Text style={[serif, { color: C.cream, fontSize: width > 120 ? 18 : 12 }]} numberOfLines={4}>
              {film.title}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export function Button({ title, onPress, kind = "primary", disabled, style }: { title: string; onPress: () => void; kind?: "primary" | "ghost"; disabled?: boolean; style?: ViewStyle }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, kind === "primary" ? s.btnPrimary : s.btnGhost, { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
      <Text style={{ color: kind === "primary" ? C.onAmber : C.cream, fontWeight: "800", fontSize: 13, letterSpacing: 1.2, textTransform: "uppercase" }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && { borderColor: C.amber, backgroundColor: C.amber }]}>
      <Text style={{ color: on ? C.onAmber : C.mute, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

/** Resenha com escudo de spoiler (autor marcou, IA detectou ou análise em andamento): toque para ler. */
type ReviewLog = { id: number; user: { id: string }; review: string | null; spoilers: boolean; spoilerBy?: string | null; spoilerReason?: string | null };

export function ReviewText({ log, lines }: { log: ReviewLog; lines?: number }) {
  const [open, setOpen] = useState(false);
  if (!log.review) return null;
  if (!log.spoilers || open)
    return (
      <View style={{ gap: 4 }}>
        <T numberOfLines={open ? undefined : lines} style={{ color: C.cream }}>{log.review}</T>
        {!log.spoilers && <SpoilerFlag log={log} />}
      </View>
    );
  const label =
    log.spoilerBy === "ai" ? `Spoiler · ${log.spoilerReason ? log.spoilerReason.replace(/\.$/, "").toLowerCase() : "a análise automática encontrou"}`
    : log.spoilerBy === "community" ? "Spoiler · leitores avisaram"
    : log.spoilerBy === "pending" ? "Checando spoilers…"
    : "Spoiler · o autor avisou";
  return (
    <Pressable onPress={() => setOpen(true)} style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: log.spoilerBy === "pending" ? C.line : C.rust, paddingVertical: 8 }}>
      <T variant="small" style={{ color: log.spoilerBy === "pending" ? C.mute : C.rust }}>{label} — toque para ler</T>
    </Pressable>
  );
}

/** "tem spoiler?": 3 avisos de leitores diferentes escondem a resenha até a moderação decidir. */
function SpoilerFlag({ log }: { log: ReviewLog }) {
  const { user } = useAuth();
  const [state, setState] = useState<"idle" | "sent" | "hidden">("idle");
  if (!user || user.id === log.user.id) return null;
  if (state !== "idle") return <T variant="small" style={{ color: C.mute }}>{state === "hidden" ? "Escondida, valeu!" : "Aviso enviado"}</T>;
  const send = async () => {
    try {
      const r = await api<{ hidden: boolean }>(`/logs/${log.id}/spoiler-flag`, { body: {} });
      setState(r.hidden ? "hidden" : "sent");
    } catch (e) {
      Alert.alert("Erro", e instanceof ApiError ? e.message : "Erro ao enviar");
    }
  };
  return (
    <Pressable
      hitSlop={8}
      onPress={() =>
        Alert.alert("Tem spoiler?", "Esta resenha conta algo que estraga o filme (final, reviravolta, quem morre)?", [
          { text: "Cancelar", style: "cancel" },
          { text: "Sim, tem spoiler", style: "destructive", onPress: send },
        ])
      }
    >
      <T variant="small" style={{ color: C.mute }}>tem spoiler?</T>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Avatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  const ini = name.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#141414", fontWeight: "800", fontSize: size * 0.4 }}>{ini}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.ink },
  pad: { padding: 16, gap: 16 },
  body: { color: C.cream, fontSize: 15, lineHeight: 22 },
  title: { ...serif, color: C.cream, fontSize: 32 },
  h2: { ...serif, color: C.cream, fontSize: 21 },
  label: { color: C.mute, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", fontWeight: "800" },
  mute: { color: C.mute, fontSize: 14 },
  small: { color: C.mute, fontSize: 11 },
  poster: { overflow: "hidden" },
  btn: { paddingVertical: 13, paddingHorizontal: 18, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: C.amber },
  btnPrimary: { backgroundColor: C.amber },
  btnGhost: { borderColor: C.cream },
  chip: { borderWidth: 1, borderColor: C.line, paddingVertical: 6, paddingHorizontal: 12 },
  card: { backgroundColor: C.ink2, borderColor: C.line, borderWidth: 1, padding: 16, gap: 8 },
  input: { backgroundColor: C.ink, borderColor: C.line, borderBottomColor: C.cream, borderWidth: 1, padding: 12, color: C.cream, fontSize: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
