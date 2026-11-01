import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getMyRole } from "@/lib/content.functions";
import { isSessionExpired } from "@/lib/security";

type AuthState = { session: Session | null; isAdmin: boolean; ready: boolean; signOut: () => Promise<void> };

const AuthCtx = createContext<AuthState>({ session: null, isAdmin: false, ready: false, signOut: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/", replace: true });
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        void router.invalidate();
        if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
      }
    });
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  // Rol desde el servidor (nunca desde almacenamiento local)
  useEffect(() => {
    if (!session) {
      setIsAdmin(false);
      return;
    }
    let alive = true;
    getMyRole()
      .then((r) => alive && setIsAdmin(r.isAdmin))
      .catch(() => alive && setIsAdmin(false));
    return () => {
      alive = false;
    };
  }, [session?.user.id]);

  // Límite de sesión: 8 horas
  useEffect(() => {
    if (!session) return;
    const check = () => {
      if (isSessionExpired(session.user.last_sign_in_at, Date.now())) void signOut();
    };
    check();
    const t = window.setInterval(check, 60_000);
    return () => window.clearInterval(t);
  }, [session]);

  return <AuthCtx.Provider value={{ session, isAdmin, ready, signOut }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
