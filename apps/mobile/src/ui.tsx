// Peças visuais do app — mesma identidade "sala de projeção" da web.
import { useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View, type TextProps, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import type { FilmSummary } from "@claquete/shared";
import { api, ApiError } from "./api";
import { useAuth } from "./auth";

export const C = {
  ink: "#0a0a12",
  ink2: "#11111c",
  ink3: "#1b1a2a",
  line: "#2a2940",
  cream: "#f5efe4",
  mute: "#a6a3bb",
  dim: "#6c6987",
  amber: "#ffc247",
  amber2: "#ffd98a",
  rust: "#ef4f5a",
  teal: "#3ec5b0",
  plum: "#8f7cf8",
};

export const serif = { fontWeight: "800" as const, letterSpacing: -0.4 };

export function T({ style, variant = "body", ...p }: TextProps & { variant?: "body" | "title" | "h2" | "label" | "mute" | "small" }) {
  return <Text {...p} style={[s[variant], style]} />;
}

export function Poster({ film, width = 100, onPress }: { film: FilmSummary; width?: number; onPress?: () => void }) {
  const router = useRouter();
  const hue = (film.id * 47) % 360;
  return (
    <Pressable onPress={onPress ?? (() => router.push(`/filme/${film.id}`))} style={{ width }}>
      <View style={[s.poster, { width, height: width * 1.5, backgroundColor: `hsl(${hue}, 40%, 20%)` }]}>
        {film.posterUrl ? (
          <Image source={{ uri: film.posterUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={{ flex: 1, justifyContent: "space-between", padding: 8 }}>
            <T variant="small">{film.year ?? ""}</T>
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
      <Text style={{ color: kind === "primary" ? "#1a1306" : C.cream, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && { borderColor: C.amber, backgroundColor: "rgba(240,168,48,0.15)" }]}>
      <Text style={{ color: on ? C.amber2 : C.mute, fontSize: 13 }}>{label}</Text>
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
    log.spoilerBy === "ai" ? `🤖 A IA detectou spoiler${log.spoilerReason ? `: ${log.spoilerReason.replace(/\.$/, "")}` : ""}`
    : log.spoilerBy === "community" ? "🙋 Leitores avisaram que tem spoiler"
    : log.spoilerBy === "pending" ? "⏳ Checando spoilers…"
    : "⚠️ Contém spoilers";
  return (
    <Pressable onPress={() => setOpen(true)} style={{ borderWidth: 1, borderStyle: "dashed", borderColor: C.rust, borderRadius: 8, padding: 8 }}>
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
      <Text style={{ color: C.ink, fontWeight: "800", fontSize: size * 0.4 }}>{ini}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.ink },
  pad: { padding: 16, gap: 16 },
  body: { color: C.cream, fontSize: 15, lineHeight: 21 },
  title: { ...serif, color: C.cream, fontSize: 30 },
  h2: { ...serif, color: C.cream, fontSize: 20 },
  label: { color: C.mute, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: "700" },
  mute: { color: C.mute, fontSize: 14 },
  small: { color: C.mute, fontSize: 11 },
  poster: { borderRadius: 8, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.08)" },
  btn: { borderRadius: 999, paddingVertical: 12, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  btnPrimary: { backgroundColor: C.amber },
  btnGhost: { borderWidth: 1, borderColor: C.line },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  card: { backgroundColor: C.ink2, borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  input: { backgroundColor: C.ink, borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 12, color: C.cream, fontSize: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
