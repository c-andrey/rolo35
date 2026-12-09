import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../src/auth";
import { C, displayFont } from "../src/ui";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.ink },
          headerTintColor: C.cream,
          headerTitleStyle: { fontFamily: displayFont, fontWeight: "700" },
          contentStyle: { backgroundColor: C.ink },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="entrar" options={{ headerShown: false }} />
        <Stack.Screen name="filme/[id]" options={{ title: "" }} />
        <Stack.Screen name="registrar/[id]" options={{ title: "Registrar", presentation: "modal" }} />
        <Stack.Screen name="cineclube/[id]" options={{ title: "Cineclube" }} />
        <Stack.Screen name="jogos" options={{ title: "Jogos" }} />
        <Stack.Screen name="jogo/[game]" options={{ title: "Jogo" }} />
      </Stack>
    </AuthProvider>
  );
}
