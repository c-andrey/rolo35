import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, Text, View, type ColorValue } from "react-native";
import { useAuth } from "../../src/auth";
import { C, displayFont } from "../../src/ui";

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { user, ready } = useAuth();
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.ink, justifyContent: "center" }}><ActivityIndicator color={C.amber} /></View>;
  if (!user) return <Redirect href="/entrar" />;
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.ink },
        headerTintColor: C.cream,
        headerTitleStyle: { fontFamily: displayFont, fontWeight: "700" },
        tabBarStyle: { backgroundColor: C.ink, borderTopColor: C.rule },
        tabBarActiveTintColor: C.amber2,
        tabBarInactiveTintColor: C.dim,
        sceneStyle: { backgroundColor: C.ink },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: icon("◉") }} />
      <Tabs.Screen name="busca" options={{ title: "Buscar", tabBarIcon: icon("⌕") }} />
      <Tabs.Screen name="duelos" options={{ title: "Duelos", tabBarIcon: icon("×") }} />
      <Tabs.Screen name="pra-hoje" options={{ title: "Pra hoje", tabBarIcon: icon("☾") }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: icon("○") }} />
    </Tabs>
  );
}
