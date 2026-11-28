import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { createPublicClient, clientIp } from "./supabase-public";
import {
  HOUR_MS,
  SIGNUP_MAX_PER_DAY,
  checkLock,
  formatWait,
  registerFailure,
} from "@/lib/security";
/*
ARCHIVO QUE GESTIONA LA UATENTICACION DE USUARIO EN EL SISTEMA.
*/
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
});
//INICIO DE SECCION.....
type SignInResult =
  { ok: true; accessToken: string; refreshToken: string } | { ok: false; message: string };

export type AuthenticatedUser = { id: string; email: string; name: string; isAdmin: boolean };
//ratelimit para no saturacion de peticiones.
export const signInLimited = createServerFn({ method: "POST" })
  .validator((input: unknown) => credentials.parse(input))
  .handler(async ({ data }): Promise<SignInResult> => {
    const { readLimit, writeLimit, clearLimit } = await import("./rate-limit.server");
    const ip = clientIp((n) => getRequestHeader(n));
    const key = `login:${ip}`;
    const now = Date.now();
    const { state, windowStart } = await readLimit(key);
    const lock = checkLock(state, now);
    if (!lock.allowed) {
      return {
        ok: false,
        message: `Demasiados intentos. Intente de nuevo en ${formatWait(lock.retryAfterMs)}.`,
      };
    }
    //CREACION DE UN NUEVO PERFIL DE USUARIO...
    const sb = createPublicClient();
    const { data: auth, error } = await sb.auth.signInWithPassword(data);
    if (error || !auth.session) {
      const next = registerFailure(state, now);
      await writeLimit(key, next, windowStart);
      if (error?.code === "email_not_confirmed") {
        return { ok: false, message: "Confirme su correo antes de ingresar." };
      }
      const locked = checkLock(next, now);
      return {
        ok: false,
        message: locked.allowed
          ? "Correo o contraseña incorrectos."
          : `Cuenta bloqueada temporalmente. Intente en ${formatWait(locked.retryAfterMs)}.`,
      };
    }
    await clearLimit(key);
    return {
      ok: true,
      accessToken: auth.session.access_token,
      refreshToken: auth.session.refresh_token,
    };
  });

const signupInput = credentials.extend({
  fullName: z.string().trim().min(2).max(120),
  redirectTo: z.string().url().max(300),
});
// RATE LIMIT PARA LA IP QUE LO INTENTE DEMACIADO...
export const signUpLimited = createServerFn({ method: "POST" })
  .validator((input: unknown) => signupInput.parse(input))
  .handler(async ({ data }): Promise<{ ok: boolean; message: string }> => {
    const { hitWindow } = await import("./rate-limit.server");
    const ip = clientIp((n) => getRequestHeader(n));
    const allowed = await hitWindow(`signup:${ip}`, SIGNUP_MAX_PER_DAY, 24 * HOUR_MS);
    if (!allowed)
      return { ok: false, message: "Límite de registros alcanzado para esta red. Intente mañana." };

    const origin = getRequestHeader("origin");
    const redirect = origin && data.redirectTo.startsWith(origin) ? data.redirectTo : undefined;
    const sb = createPublicClient();
    const { error } = await sb.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { full_name: data.fullName },
        ...(redirect ? { emailRedirectTo: redirect } : {}),
      },
    });
    if (error) return { ok: false, message: "No pudimos crear la cuenta. Revise los datos." };
    return { ok: true, message: "Le enviamos un correo para confirmar su cuenta." };
  });

export const getSessionUser = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z
      .object({
        accessToken: z.string().min(20),
        // Supabase no garantiza una longitud mínima fija para refresh tokens.
        // Solo se exige que exista y se limita su tamaño para evitar entradas anómalas.
        refreshToken: z.string().min(1).max(4096),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<AuthenticatedUser | null> => {
    const sb = createPublicClient();

    const { data: sessionData, error: sessionError } = await sb.auth.setSession({
      access_token: data.accessToken,
      refresh_token: data.refreshToken,
    });

    if (sessionError || !sessionData.user) {
      return null;
    }

    const userId = sessionData.user.id;

    const { data: roles, error: rolesError } = await sb
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (rolesError) {
      throw new Error("No se pudieron consultar los permisos del usuario.");
    }

    const isAdmin = roles?.some((item) => item.role === "admin") ?? false;

    return {
      id: userId,
      email: sessionData.user.email ?? "",
      name: String(
        sessionData.user.user_metadata?.["full_name"] ??
          sessionData.user.email?.split("@")[0] ??
          "Viajero",
      ),
      isAdmin,
    };
  });
