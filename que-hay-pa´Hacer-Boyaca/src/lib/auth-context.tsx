import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { getSessionUser, signInLimited, type AuthenticatedUser } from "@/lib/api/auth.functions";

const SESSION_KEY = "boyaca:supabase-session";
type StoredSession = { accessToken: string; refreshToken: string };
type AuthState = {
  session: StoredSession | null;
  user: AuthenticatedUser | null;
  isAdmin: boolean;
  ready: boolean;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; message?: string; isAdmin?: boolean }>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<AuthState>({
  session: null,
  user: null,
  isAdmin: false,
  ready: false,
  signIn: async () => ({ ok: false, message: "Autenticación no disponible." }),
  signOut: async () => {},
});

function readSession(): StoredSession | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    if (!value || typeof value !== "object") return null;
    if (!("accessToken" in value) || !("refreshToken" in value)) return null;
    if (typeof value.accessToken !== "string" || typeof value.refreshToken !== "string")
      return null;
    return { accessToken: value.accessToken as string, refreshToken: value.refreshToken as string };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    const stored = readSession();
    if (!stored) {
      setReady(true);
      return;
    }
    setSession(stored);
    void getSessionUser({ data: stored })
      .then((account) => {
        if (!account) {
          localStorage.removeItem(SESSION_KEY);
          setSession(null);
          setUser(null);
        } else {
          setUser(account);
        }
      })
      .catch(() => {
        localStorage.removeItem(SESSION_KEY);
        setSession(null);
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const result = await signInLimited({
        data: { email, password },
      });

      if (!result.ok) {
        return result;
      }

      const next = {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      };

      const account = await getSessionUser({ data: next });

      if (!account) {
        localStorage.removeItem(SESSION_KEY);
        setSession(null);
        setUser(null);

        return {
          ok: false,
          message: "No pudimos validar la sesión.",
        };
      }

      localStorage.setItem(SESSION_KEY, JSON.stringify(next));

      setSession(next);
      setUser(account);

      return {
        ok: true,
        isAdmin: account.isAdmin,
      };
    } catch (error) {
      console.error("[AUTH] Error durante el inicio de sesión:", error);

      localStorage.removeItem(SESSION_KEY);
      setSession(null);
      setUser(null);

      return {
        ok: false,
        message: "Ocurrió un error al validar tu acceso. Intente nuevamente.",
      };
    }
  };

  const signOut = async () => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setUser(null);
    await queryClient.cancelQueries();
    queryClient.clear();
    await navigate({ to: "/", replace: true });
  };

  return (
    <AuthCtx.Provider
      value={{ session, user, isAdmin: user?.isAdmin ?? false, ready, signIn, signOut }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
