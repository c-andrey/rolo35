import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../src/auth";
import { ApiError } from "../src/api";
import { Button, C, T, s } from "../src/ui";

export default function Entrar() {
  const { user, login, signup } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [f, setF] = useState({ login: "", password: "", handle: "", displayName: "", email: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Redirect href="/" />;
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (mode === "login") await login(f.login.trim(), f.password);
      else await signup({ handle: f.handle.trim(), displayName: f.displayName.trim(), email: f.email.trim(), password: f.password });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Erro");
    } finally {
      setBusy(false);
    }
  };
  const input = (k: keyof typeof f, placeholder: string, extra: object = {}) => (
    <TextInput value={f[k]} onChangeText={set(k)} placeholder={placeholder} placeholderTextColor={C.dim} autoCapitalize="none" style={s.input} {...extra} />
  );
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[s.pad, { flexGrow: 1, justifyContent: "center" }]}>
        <T variant="label" style={{ color: C.amber }}>escurinho</T>
        <T variant="title">{mode === "login" ? "Seu diário de cinema" : "Crie sua conta"}</T>
        <T variant="mute">Registre, duele, descubra seu DNA cinéfilo e escolha o filme da noite com a turma.</T>
        <View style={{ gap: 10, marginTop: 8 }}>
          {mode === "signup" ? (
            <>
              {input("displayName", "Nome", { autoCapitalize: "words" })}
              {input("handle", "Nome de usuário")}
              {input("email", "E-mail", { keyboardType: "email-address" })}
            </>
          ) : (
            input("login", "E-mail ou usuário")
          )}
          {input("password", "Senha", { secureTextEntry: true })}
        </View>
        {err && <T style={{ color: C.rust }}>{err}</T>}
        <Button title={busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"} onPress={submit} disabled={busy} />
        <Button kind="ghost" title={mode === "login" ? "Não tenho conta" : "Já tenho conta"} onPress={() => setMode(mode === "login" ? "signup" : "login")} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
