// Peças visuais do app — mesma paleta "sala escura" da web.
import { Image, Pressable, StyleSheet, Text, View, type TextProps, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import type { FilmSummary } from "@claquete/shared";

export const C = {
  ink: "#0e0c0a",
  ink2: "#17130f",
  ink3: "#221c16",
  line: "#2f271f",
  cream: "#f3e9da",
  mute: "#a89a87",
  dim: "#6f6353",
  amber: "#f0a830",
  amber2: "#ffcf73",
  rust: "#d65a3a",
  teal: "#4fb3a5",
  plum: "#9b6bd1",
};

export const serif = { fontFamily: "Georgia", fontWeight: "600" as const };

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
      <Text style={{ color: kind === "primary" ? "#1a1206" : C.cream, fontWeight: "700" }}>{title}</Text>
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
