import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Me } from "@claquete/shared";
import { api, loadToken, saveToken } from "./api";

type Ctx = {
  user: Me | null;
  ready: boolean;
  login: (login: string, password: string) => Promise<void>;
  signup: (d: { handle: string; displayName: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setUser((await api<{ user: Me }>("/me")).user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      if (await loadToken()) await refresh();
      setReady(true);
    })();
  }, [refresh]);

  const finish = async (r: { token: string; user: Me }) => {
    await saveToken(r.token);
    setUser(r.user);
  };
  const value: Ctx = {
    user,
    ready,
    refresh,
    login: async (login, password) => finish(await api("/auth/login", { body: { login, password } })),
    signup: async (d) => finish(await api("/auth/signup", { body: d })),
    logout: async () => {
      await api("/auth/logout", { body: {} }).catch(() => {});
      await saveToken(null);
      setUser(null);
    },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
}
