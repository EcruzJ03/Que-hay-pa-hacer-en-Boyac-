import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import {
  HOUR_MS,
  SIGNUP_MAX_PER_DAY,
  checkLock,
  formatWait,
  registerFailure,
} from "@/lib/security";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
});

type SignInResult =
  { ok: true; accessToken: string; refreshToken: string } | { ok: false; message: string };

export const signInLimited = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => credentials.parse(input))
  .handler(async ({ data }): Promise<SignInResult> => {
    const { createPublicClient, clientIp } = await import("./supabase-public.server");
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

export const signUpLimited = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => signupInput.parse(input))
  .handler(async ({ data }): Promise<{ ok: boolean; message: string }> => {
    const { createPublicClient, clientIp } = await import("./supabase-public.server");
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
      options: { data: { full_name: data.fullName }, emailRedirectTo: redirect },
    });
    if (error) return { ok: false, message: "No pudimos crear la cuenta. Revise los datos." };
    return { ok: true, message: "Le enviamos un correo para confirmar su cuenta." };
  });
