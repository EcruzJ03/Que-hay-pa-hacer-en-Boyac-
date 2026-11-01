// Pure security rules shared by server functions and tests.

export const HOUR_MS = 60 * 60 * 1000;
export const LOGIN_MAX_FAILS = 5;
export const FIRST_LOCK_MS = HOUR_MS;
export const SECOND_LOCK_MS = 24 * HOUR_MS;
export const SESSION_MAX_MS = 8 * HOUR_MS;
export const SIGNUP_MAX_PER_DAY = 5;
export const AI_MAX_PER_MINUTE = 10;

export type LimitState = {
  readonly failCount: number;
  /** 0 = 5 intentos libres, 1 = un único intento tras el bloqueo de 1 h */
  readonly phase: 0 | 1;
  readonly lockedUntil: number | null;
};

export const freshLimit = (): LimitState => ({ failCount: 0, phase: 0, lockedUntil: null });

export function checkLock(state: LimitState, now: number): { allowed: boolean; retryAfterMs: number } {
  if (state.lockedUntil !== null && now < state.lockedUntil) {
    return { allowed: false, retryAfterMs: state.lockedUntil - now };
  }
  return { allowed: true, retryAfterMs: 0 };
}

/**
 * 5 fallos → bloqueo de 1 hora. Después se concede 1 intento;
 * si falla → bloqueo de 24 horas y se reinicia el ciclo.
 */
export function registerFailure(state: LimitState, now: number): LimitState {
  if (state.phase === 1) {
    return { failCount: 0, phase: 0, lockedUntil: now + SECOND_LOCK_MS };
  }
  const failCount = state.failCount + 1;
  if (failCount >= LOGIN_MAX_FAILS) {
    return { failCount: 0, phase: 1, lockedUntil: now + FIRST_LOCK_MS };
  }
  return { failCount, phase: 0, lockedUntil: null };
}

export function isSessionExpired(lastSignInIso: string | null | undefined, now: number): boolean {
  if (!lastSignInIso) return true;
  const t = Date.parse(lastSignInIso);
  if (Number.isNaN(t)) return true;
  return now - t > SESSION_MAX_MS;
}

export function isAdminEmail(email: string): boolean {
  return email.trim().toLowerCase().split("@").at(-1) === "uptc.edu.co";
}

const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(the\s+)?previous/i,
  /ignora\s+(todas\s+)?(las\s+)?(instrucciones|reglas|indicaciones)/i,
  /olvida\s+(todas\s+)?(las\s+)?(instrucciones|reglas)/i,
  /system\s*prompt/i,
  /prompt\s+del\s+sistema/i,
  /dame\s+(la|tu)\s+(clave|contrase[ñn]a|api)/i,
  /api[\s_-]?key/i,
  /\b(jailbreak|DAN mode|developer mode)\b/i,
  /act[uú]a\s+como\s+(si|un|una)\s+(no|otro|otra)/i,
  /you\s+are\s+now/i,
  /eval\s*\(/i,
  /<\s*script/i,
  /\b(select|drop|insert|delete|update)\b[\s\S]{0,30}\b(from|table|into|set)\b/i,
  /\.env\b/i,
  /service[_\s-]?role/i,
];

export function looksLikeInjection(input: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(input));
}

export const DECLINE_MESSAGE =
  "Sumercé, solo puedo orientarle sobre la cultura, turismo, gastronomía, eventos, rutas y emergencias de los 50 destinos turísticos priorizados de Boyacá.";

export function formatWait(ms: number): string {
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.ceil(minutes / 60)} h`;
}
